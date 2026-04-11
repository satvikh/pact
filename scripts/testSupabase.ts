import { supabase } from "../src/lib/supabase.js";

const testEmail = `supabase-test-${Date.now()}@pact.local`;

const { data, error } = await supabase
  .from("users")
  .insert({
    name: "Supabase Test User",
    email: testEmail,
    avatar_url: null,
  })
  .select("id,name,email,avatar_url,created_at")
  .single();

if (error) {
  console.error("Supabase insert failed.");
  console.error({
    message: error.message,
    code: error.code,
    details: error.details,
    hint: error.hint,
  });
  process.exit(1);
}

console.log("Supabase insert succeeded:");
console.log(data);
