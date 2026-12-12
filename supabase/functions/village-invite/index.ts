import { createClient } from "npm:@supabase/supabase-js@2.49.4";
const allowed = new Set(["http://localhost:8088","https://srmdctrust.org","https://aged-resonance-7e94.srmdchtrustbodabanda.workers.dev"]);
Deno.serve(async (req) => {
 const origin=req.headers.get("Origin")||"";
 const headers={"Access-Control-Allow-Origin":allowed.has(origin)?origin:"null","Access-Control-Allow-Headers":"authorization,apikey,content-type,x-client-info","Access-Control-Allow-Methods":"POST,OPTIONS","Vary":"Origin","Cache-Control":"no-store","Content-Type":"application/json"};
 const reply=(status:number,message:string)=>new Response(JSON.stringify({message}),{status,headers});
 if(!allowed.has(origin))return reply(403,"Origin not allowed");
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return reply(405,"Method not allowed");
 const jwt=req.headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1];
 if(!jwt)return reply(401,"Sign in required");
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!key)return reply(503,"Invitation service unavailable");
 const admin=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error}=await admin.auth.getUser(jwt);
 if(error||!user)return reply(401,"Sign in required");
 let body: Record<string, unknown>;
 try {
   const raw = await req.text();
   if (raw.length > 2048) return reply(400, "Invalid request");
   body = JSON.parse(raw);
   if (!body || typeof body !== "object" || Array.isArray(body)) return reply(400, "Invalid request");
 } catch { return reply(400, "Invalid request"); }

 if (body.action === "resend_signup") {
   const target = body.userId;
   if (typeof target !== "string" || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(target)) {
     return reply(400, "Invalid signup account");
   }
   const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
   if (!anonKey) return reply(503, "Confirmation service unavailable");
   const { data: address, error: reservationError } = await admin.rpc("phase28c_reserve_signup_resend", {
     p_actor: user.id, p_target: target
   });
   if (reservationError?.hint === "resend_limit") return reply(429, "Please wait before resending.");
   if (reservationError || !address) return reply(403, "No eligible signup or permission to resend.");
   // Use the signup confirmation template and the existing Supabase Site URL.
   const auth = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
   const { error: resendError } = await auth.auth.resend({ type: "signup", email: address });
   if (resendError) return reply(502, "Confirmation email could not be sent.");
   return reply(200, "Confirmation email requested.");
 }
 if (body.action !== undefined) return reply(400, "Invalid action");
 const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
 const {data:id,error:reserveError}=await admin.rpc("phase28c_invite_reserve",{p_actor:user.id,p_email:email});
 if(reserveError||!id)return reply(403,"Invitation not permitted, account already exists, or rate limit reached.");
 // Fixed allowlisted destination; never take a redirect URL from the request body.
 const redirectTo=origin+"/village-invite/";
 const {data, error:inviteError}=await admin.auth.admin.inviteUserByEmail(email,{redirectTo});
 const update=await admin.from("village_member_invites").update({status:inviteError?"failed":"sent",invited_user_id:data?.user?.id??null}).eq("id",id);
 if(update.error)return reply(503,"Invitation outcome uncertain; review the account before retrying.");
 if(inviteError)return reply(400,"Invitation could not be sent. Review email delivery or existing account.");
 return reply(200,"Invitation sent. Membership remains unapproved until activated separately.");
});
