//#region worker-crypto.ts
var encoder = new TextEncoder();
var decoder = new TextDecoder();
function bytesToBase64(bytes) {
	let binary = "";
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary);
}
function base64ToBytes(value) {
	const binary = atob(value);
	return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
async function deriveKey(secret) {
	const digest = await crypto.subtle.digest("SHA-256", encoder.encode(secret));
	return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}
async function encryptSecret(value, secret) {
	const iv = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(12));
	const key = await deriveKey(secret);
	const ciphertext = await crypto.subtle.encrypt({
		name: "AES-GCM",
		iv
	}, key, encoder.encode(value));
	return JSON.stringify({
		v: 1,
		iv: bytesToBase64(iv),
		data: bytesToBase64(new Uint8Array(ciphertext))
	});
}
async function decryptSecret(payload, secret) {
	const parsed = JSON.parse(payload);
	const key = await deriveKey(secret);
	const plaintext = await crypto.subtle.decrypt({
		name: "AES-GCM",
		iv: base64ToBytes(parsed.iv)
	}, key, base64ToBytes(parsed.data));
	return decoder.decode(plaintext);
}
async function hmacHex(secret, value) {
	const key = await crypto.subtle.importKey("raw", encoder.encode(secret), {
		name: "HMAC",
		hash: "SHA-256"
	}, false, ["sign"]);
	return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value)))].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
function timingSafeEqual(a, b) {
	if (a.length !== b.length) return false;
	let diff = 0;
	for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
	return diff === 0;
}
//#endregion
//#region worker-supabase.ts
function baseHeaders(env, token, service = false) {
	const key = service ? env.SUPABASE_SERVICE_ROLE_KEY : env.SUPABASE_ANON_KEY;
	if (!env.SUPABASE_URL || !key) throw new Error("Supabase is not configured.");
	return new Headers({
		apikey: key,
		Authorization: `Bearer ${service ? key : token || key}`
	});
}
async function supabaseRequest(env, path, init = {}, token, service = false) {
	const headers = baseHeaders(env, token, service);
	new Headers(init.headers).forEach((value, key) => headers.set(key, value));
	return fetch(`${env.SUPABASE_URL}${path}`, {
		...init,
		headers
	});
}
function bearerToken(request) {
	const header = request.headers.get("Authorization") || "";
	return header.startsWith("Bearer ") ? header.slice(7) : "";
}
async function requireUser(request, env) {
	const token = bearerToken(request);
	if (!token) return null;
	const response = await supabaseRequest(env, "/auth/v1/user", { method: "GET" }, token);
	if (!response.ok) return null;
	return await response.json();
}
async function restJson(env, path, init = {}, token, service = false) {
	const response = await supabaseRequest(env, path, init, token, service);
	if (!response.ok) throw new Error(await response.text() || `Supabase request failed (${response.status}).`);
	if (response.status === 204) return void 0;
	const text = await response.text();
	return text ? JSON.parse(text) : void 0;
}
//#endregion
//#region worker-stripe.ts
async function stripeForm(secret, endpoint, values) {
	const body = new URLSearchParams();
	for (const [key, value] of Object.entries(values)) if (value !== void 0 && value !== "") body.set(key, value);
	const response = await fetch(`https://api.stripe.com/v1/${endpoint}`, {
		method: "POST",
		headers: {
			Authorization: `Bearer ${secret}`,
			"Content-Type": "application/x-www-form-urlencoded"
		},
		body
	});
	const data = await response.json();
	if (!response.ok) {
		const error = data.error;
		throw new Error(error?.message || "Stripe request failed.");
	}
	return data;
}
async function verifyStripeWebhook(rawBody, signatureHeader, secret) {
	const entries = signatureHeader.split(",").map((part) => part.split("="));
	const timestamp = entries.find(([key]) => key === "t")?.[1];
	const signatures = entries.filter(([key]) => key === "v1").map(([, value]) => value);
	if (!timestamp || signatures.length === 0) return false;
	if (Math.abs(Date.now() / 1e3 - Number(timestamp)) > 300) return false;
	const expected = await hmacHex(secret, `${timestamp}.${rawBody}`);
	return signatures.some((signature) => timingSafeEqual(signature, expected));
}
//#endregion
//#region worker.ts
var providers = /* @__PURE__ */ new Set([
	"openai",
	"anthropic",
	"google",
	"openrouter",
	"custom"
]);
var planLabels = {
	free: {
		price: "$0",
		label: "Free"
	},
	writer: {
		price: "$9",
		label: "Writer"
	},
	studio: {
		price: "$19",
		label: "Studio"
	},
	pro: {
		price: "$39",
		label: "Professional"
	}
};
function json(data, status = 200, extra = {}) {
	return Response.json(data, {
		status,
		headers: {
			"Cache-Control": "no-store",
			"X-Content-Type-Options": "nosniff",
			"Referrer-Policy": "strict-origin-when-cross-origin",
			...Object.fromEntries(new Headers(extra))
		}
	});
}
function isConfigured(env) {
	return Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY);
}
function isDemo(env) {
	return env.DEMO_MODE === "true" || !isConfigured(env);
}
function appOrigin(request, env) {
	return (env.APP_URL || new URL(request.url).origin).replace(/\/$/, "");
}
async function readJson(request) {
	if (!(request.headers.get("Content-Type") || "").includes("application/json")) throw new Error("Expected a JSON request body.");
	return await request.json();
}
async function authOrDemo(request, env) {
	if (isDemo(env)) return {
		demo: true,
		user: null,
		token: ""
	};
	return {
		demo: false,
		user: await requireUser(request, env),
		token: bearerToken(request)
	};
}
async function handleProjects(request, env, url) {
	const auth = await authOrDemo(request, env);
	if (auth.demo && !auth.user) {
		if (request.method === "GET") return json({
			projects: [],
			demo: true
		});
		return json({
			ok: true,
			demo: true
		});
	}
	if (!auth.user) return json({ error: "Authentication required." }, 401);
	if (request.method === "GET") return json({ projects: (await restJson(env, "/rest/v1/projects?select=data&order=updated_at.desc", { method: "GET" }, auth.token)).map((row) => row.data) });
	if (request.method === "POST" || request.method === "PUT") {
		const project = await readJson(request);
		const id = typeof project.id === "string" ? project.id : "";
		if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) return json({ error: "Cloud projects require a UUID project ID." }, 400);
		const existing = await restJson(env, `/rest/v1/projects?id=eq.${encodeURIComponent(id)}&select=id&limit=1`, { method: "GET" }, auth.token);
		const profile = await getProfile(env, auth.token);
		if (!existing.length && (profile?.subscription_tier || "free") === "free") {
			if ((await restJson(env, "/rest/v1/projects?select=id&limit=3", { method: "GET" }, auth.token)).length >= 2) return json({ error: "The Free plan includes two active projects. Upgrade to create another." }, 403);
		}
		const body = {
			id,
			user_id: auth.user.id,
			title: String(project.title || "Untitled Project").slice(0, 250),
			genre: String(project.genre || "Fiction").slice(0, 120),
			description: String(project.description || "").slice(0, 5e3),
			data: project,
			updated_at: (/* @__PURE__ */ new Date()).toISOString()
		};
		await restJson(env, "/rest/v1/projects?on_conflict=id", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Prefer: "resolution=merge-duplicates,return=minimal"
			},
			body: JSON.stringify(body)
		}, auth.token);
		return json({ ok: true });
	}
	if (request.method === "DELETE") {
		const id = url.searchParams.get("id") || "";
		if (!id) return json({ error: "Project ID is required." }, 400);
		await restJson(env, `/rest/v1/projects?id=eq.${encodeURIComponent(id)}`, {
			method: "DELETE",
			headers: { Prefer: "return=minimal" }
		}, auth.token);
		return json({ ok: true });
	}
	return json({ error: "Method not allowed." }, 405);
}
async function handleKeys(request, env) {
	const auth = await authOrDemo(request, env);
	if (auth.demo && !auth.user) return request.method === "GET" ? json({
		providers: [],
		demo: true
	}) : json({ error: "Connect Supabase before saving provider credentials." }, 503);
	if (!auth.user) return json({ error: "Authentication required." }, 401);
	if (request.method === "GET") return json({ providers: await restJson(env, "/rest/v1/provider_keys?select=provider,model,base_url&order=provider", { method: "GET" }, auth.token) });
	if (request.method === "POST") {
		if (!env.ARC_ENCRYPTION_KEY) return json({ error: "ARC_ENCRYPTION_KEY is not configured." }, 503);
		const body = await readJson(request);
		const provider = String(body.provider || "").toLowerCase();
		if (!providers.has(provider)) return json({ error: "Unsupported provider." }, 400);
		if (!body.apiKey || body.apiKey.length < 8) return json({ error: "Enter a valid API key." }, 400);
		if (body.baseUrl) {
			let endpoint;
			try {
				endpoint = new URL(body.baseUrl);
			} catch {
				return json({ error: "Enter a valid provider endpoint URL." }, 400);
			}
			if (endpoint.protocol !== "https:") return json({ error: "Provider endpoints must use HTTPS." }, 400);
			const host = endpoint.hostname.toLowerCase();
			if (host === "localhost" || host.endsWith(".local") || host === "127.0.0.1" || host === "::1") return json({ error: "Private provider endpoints are not allowed." }, 400);
		}
		const current = await restJson(env, "/rest/v1/provider_keys?select=provider&limit=3", { method: "GET" }, auth.token);
		const profile = await getProfile(env, auth.token);
		if (!current.some((item) => item.provider === provider) && (profile?.subscription_tier || "free") === "free" && current.length >= 1) return json({ error: "The Free plan includes one connected AI provider. Upgrade to connect another." }, 403);
		const encrypted = await encryptSecret(body.apiKey, env.ARC_ENCRYPTION_KEY);
		await restJson(env, "/rest/v1/provider_keys?on_conflict=user_id,provider", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Prefer: "resolution=merge-duplicates,return=minimal"
			},
			body: JSON.stringify({
				user_id: auth.user.id,
				provider,
				encrypted_key: encrypted,
				model: String(body.model || "").slice(0, 200),
				base_url: body.baseUrl ? String(body.baseUrl).slice(0, 1e3) : null,
				updated_at: (/* @__PURE__ */ new Date()).toISOString()
			})
		}, auth.token);
		return json({ ok: true });
	}
	if (request.method === "DELETE") {
		const body = await readJson(request);
		const provider = String(body.provider || "").toLowerCase();
		await restJson(env, `/rest/v1/provider_keys?provider=eq.${encodeURIComponent(provider)}`, {
			method: "DELETE",
			headers: { Prefer: "return=minimal" }
		}, auth.token);
		return json({ ok: true });
	}
	return json({ error: "Method not allowed." }, 405);
}
function demoReview(messages, context) {
	const latest = [...messages].reverse().find((message) => message.role === "user")?.content || "Review this project.";
	return `For ${context.match(/"title":"([^"]+)"/)?.[1] || "your manuscript"}, I would approach “${latest.slice(0, 140)}” in three passes:\n\n1. Protect the viewpoint character’s voice and immediate objective.\n2. Strengthen conflict with one concrete sensory detail or consequence.\n3. Check the result against the Codex so the revision does not create a continuity error.\n\nThis is the built-in ArcBinder demo response. Connect one of your own AI providers in Settings to generate a live model response.`;
}
async function callProvider(provider, apiKey, model, baseUrl, messages, context) {
	const system = `You are ArcBinder's writing assistant. Preserve the author's voice, never claim authorship, and give practical fiction or nonfiction guidance. Project context follows:\n${context.slice(0, 1e5)}`;
	if (provider === "anthropic") {
		const response = await fetch(baseUrl || "https://api.anthropic.com/v1/messages", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"x-api-key": apiKey,
				"anthropic-version": "2023-06-01"
			},
			body: JSON.stringify({
				model,
				max_tokens: 1800,
				system,
				messages: messages.filter((message) => message.role !== "system").map((message) => ({
					role: message.role,
					content: message.content
				}))
			})
		});
		const data = await response.json();
		if (!response.ok) throw new Error(data.error?.message || "Anthropic request failed.");
		return data.content?.map((item) => item.text || "").join("\n") || "";
	}
	if (provider === "google") {
		const endpoint = baseUrl || `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
		const response = await fetch(endpoint, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				systemInstruction: { parts: [{ text: system }] },
				contents: messages.filter((message) => message.role !== "system").map((message) => ({
					role: message.role === "assistant" ? "model" : "user",
					parts: [{ text: message.content }]
				})),
				generationConfig: {
					maxOutputTokens: 1800,
					temperature: .7
				}
			})
		});
		const data = await response.json();
		if (!response.ok) throw new Error(data.error?.message || "Gemini request failed.");
		return data.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("\n") || "";
	}
	const endpoint = baseUrl || (provider === "openrouter" ? "https://openrouter.ai/api/v1/chat/completions" : "https://api.openai.com/v1/chat/completions");
	const headers = {
		"Content-Type": "application/json",
		Authorization: `Bearer ${apiKey}`
	};
	if (provider === "openrouter") {
		headers["HTTP-Referer"] = "https://arcbinder.app";
		headers["X-Title"] = "ArcBinder";
	}
	const response = await fetch(endpoint, {
		method: "POST",
		headers,
		body: JSON.stringify({
			model,
			messages: [{
				role: "system",
				content: system
			}, ...messages],
			temperature: .7,
			max_tokens: 1800
		})
	});
	const data = await response.json();
	if (!response.ok) throw new Error(data.error?.message || `${provider} request failed.`);
	return data.choices?.[0]?.message?.content || "";
}
async function handleAi(request, env) {
	if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
	const body = await readJson(request);
	const provider = String(body.provider || "openai").toLowerCase();
	const messages = Array.isArray(body.messages) ? body.messages.slice(-30) : [];
	const context = String(body.context || "");
	if (!providers.has(provider)) return json({ error: "Unsupported provider." }, 400);
	if (isDemo(env)) return json({
		text: demoReview(messages, context),
		notice: "Demo response"
	});
	if (!await requireUser(request, env)) return json({ error: "Authentication required." }, 401);
	if (!env.ARC_ENCRYPTION_KEY) return json({ error: "Provider encryption is not configured." }, 503);
	const token = bearerToken(request);
	const connection = (await restJson(env, `/rest/v1/provider_keys?provider=eq.${encodeURIComponent(provider)}&select=encrypted_key,model,base_url&limit=1`, { method: "GET" }, token))[0];
	if (!connection) return json({ error: `Connect ${provider} in Settings before using it.` }, 400);
	return json({ text: await callProvider(provider, await decryptSecret(connection.encrypted_key, env.ARC_ENCRYPTION_KEY), connection.model, connection.base_url, messages, context) });
}
async function getProfile(env, token) {
	return (await restJson(env, "/rest/v1/profiles?select=stripe_customer_id,subscription_tier,subscription_status&limit=1", { method: "GET" }, token))[0] || null;
}
async function handleMe(request, env) {
	if (isDemo(env)) return json({
		tier: "free",
		status: "demo",
		demo: true
	});
	const user = await requireUser(request, env);
	if (!user) return json({ error: "Authentication required." }, 401);
	const profile = await getProfile(env, bearerToken(request));
	return json({
		user: {
			id: user.id,
			email: user.email,
			displayName: user.user_metadata?.display_name
		},
		tier: profile?.subscription_tier || "free",
		status: profile?.subscription_status || "inactive"
	});
}
function priceForPlan(env, plan) {
	if (plan === "writer") return env.STRIPE_PRICE_WRITER;
	if (plan === "studio") return env.STRIPE_PRICE_STUDIO;
	if (plan === "pro") return env.STRIPE_PRICE_PRO;
}
async function handleCheckout(request, env) {
	if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
	if (!env.STRIPE_SECRET_KEY) return json({ error: "Stripe is not configured yet." }, 503);
	const user = await requireUser(request, env);
	if (!user) return json({ error: "Sign in before choosing a subscription." }, 401);
	const body = await readJson(request);
	const plan = String(body.plan || "");
	const price = priceForPlan(env, plan);
	if (!price) return json({ error: "That subscription plan is not configured." }, 400);
	const profile = await getProfile(env, bearerToken(request));
	const origin = appOrigin(request, env);
	return json({ url: (await stripeForm(env.STRIPE_SECRET_KEY, "checkout/sessions", {
		mode: "subscription",
		"line_items[0][price]": price,
		"line_items[0][quantity]": "1",
		success_url: `${origin}/dashboard?billing=success`,
		cancel_url: `${origin}/pricing?billing=cancelled`,
		client_reference_id: user.id,
		customer: profile?.stripe_customer_id || void 0,
		customer_email: profile?.stripe_customer_id ? void 0 : user.email,
		"metadata[user_id]": user.id,
		"metadata[tier]": plan,
		"subscription_data[metadata][user_id]": user.id,
		"subscription_data[metadata][tier]": plan,
		allow_promotion_codes: "true"
	})).url });
}
async function handlePortal(request, env) {
	if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
	if (!env.STRIPE_SECRET_KEY) return json({ error: "Stripe is not configured yet." }, 503);
	if (!await requireUser(request, env)) return json({ error: "Authentication required." }, 401);
	const profile = await getProfile(env, bearerToken(request));
	if (!profile?.stripe_customer_id) return json({ error: "No billing account exists yet." }, 400);
	return json({ url: (await stripeForm(env.STRIPE_SECRET_KEY, "billing_portal/sessions", {
		customer: profile.stripe_customer_id,
		return_url: `${appOrigin(request, env)}/dashboard`
	})).url });
}
async function serviceUpsert(env, table, body, onConflict) {
	await restJson(env, `/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Prefer: "resolution=merge-duplicates,return=minimal"
		},
		body: JSON.stringify(body)
	}, void 0, true);
}
function tierFromPrice(env, priceId, metadataTier) {
	if (metadataTier && [
		"writer",
		"studio",
		"pro"
	].includes(metadataTier)) return metadataTier;
	if (priceId === env.STRIPE_PRICE_WRITER) return "writer";
	if (priceId === env.STRIPE_PRICE_STUDIO) return "studio";
	if (priceId === env.STRIPE_PRICE_PRO) return "pro";
	return "free";
}
async function userIdForCustomer(env, customerId) {
	return (await restJson(env, `/rest/v1/profiles?stripe_customer_id=eq.${encodeURIComponent(customerId)}&select=id&limit=1`, { method: "GET" }, void 0, true))[0]?.id;
}
async function handleWebhook(request, env) {
	if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
	if (!env.STRIPE_WEBHOOK_SECRET || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: "Webhook services are not configured." }, 503);
	const raw = await request.text();
	if (!await verifyStripeWebhook(raw, request.headers.get("Stripe-Signature") || "", env.STRIPE_WEBHOOK_SECRET)) return json({ error: "Invalid webhook signature." }, 400);
	const event = JSON.parse(raw);
	const object = event.data.object;
	if (event.type === "checkout.session.completed") {
		const userId = String(object.metadata?.user_id || object.client_reference_id || "");
		const customerId = String(object.customer || "");
		if (userId && customerId) await serviceUpsert(env, "profiles", {
			id: userId,
			stripe_customer_id: customerId,
			updated_at: (/* @__PURE__ */ new Date()).toISOString()
		}, "id");
	}
	if (event.type.startsWith("customer.subscription.")) {
		const customerId = String(object.customer || "");
		const metadata = object.metadata || {};
		const userId = String(metadata.user_id || await userIdForCustomer(env, customerId) || "");
		if (userId) {
			const first = object.items?.data?.[0];
			const priceId = first?.price?.id;
			const tier = tierFromPrice(env, priceId, String(metadata.tier || ""));
			const status = String(object.status || (event.type.endsWith(".deleted") ? "canceled" : "inactive"));
			const periodEnd = Number(object.current_period_end || first?.current_period_end || 0);
			await serviceUpsert(env, "subscriptions", {
				user_id: userId,
				stripe_customer_id: customerId,
				stripe_subscription_id: String(object.id || ""),
				stripe_price_id: priceId || null,
				tier,
				status,
				current_period_end: periodEnd ? (/* @__PURE__ */ new Date(periodEnd * 1e3)).toISOString() : null,
				cancel_at_period_end: Boolean(object.cancel_at_period_end),
				updated_at: (/* @__PURE__ */ new Date()).toISOString()
			}, "user_id");
			await serviceUpsert(env, "profiles", {
				id: userId,
				stripe_customer_id: customerId,
				subscription_tier: status === "active" || status === "trialing" ? tier : "free",
				subscription_status: status,
				updated_at: (/* @__PURE__ */ new Date()).toISOString()
			}, "id");
		}
	}
	return json({ received: true });
}
async function router(request, env) {
	const url = new URL(request.url);
	if (request.method === "OPTIONS") return new Response(null, { status: 204 });
	if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
	try {
		if (url.pathname === "/api/health") return json({
			ok: true,
			runtime: "cloudflare-workers",
			timestamp: (/* @__PURE__ */ new Date()).toISOString()
		});
		if (url.pathname === "/api/config") return json({
			supabaseUrl: env.SUPABASE_URL || "",
			supabaseAnonKey: env.SUPABASE_ANON_KEY || "",
			demoMode: isDemo(env),
			stripeEnabled: Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_PRICE_WRITER),
			plans: planLabels
		});
		if (url.pathname === "/api/me") return await handleMe(request, env);
		if (url.pathname === "/api/projects") return await handleProjects(request, env, url);
		if (url.pathname === "/api/keys") return await handleKeys(request, env);
		if (url.pathname === "/api/ai/chat") return await handleAi(request, env);
		if (url.pathname === "/api/stripe/checkout") return await handleCheckout(request, env);
		if (url.pathname === "/api/stripe/portal") return await handlePortal(request, env);
		if (url.pathname === "/api/stripe/webhook") return await handleWebhook(request, env);
		return json({ error: "API route not found." }, 404);
	} catch (error) {
		console.error(error);
		return json({ error: error instanceof Error ? error.message : "Unexpected server error." }, 500);
	}
}
//#endregion
//#region \0virtual:cloudflare/worker-entry
var worker_entry_default = { fetch: router };
//#endregion
export { worker_entry_default as default };
