import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

// Explicitly requested public image hosting. Does not grant upload or table access.
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Supabase 서버 설정이 필요합니다.");
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const { data: buckets, error: listError } = await db.storage.listBuckets();
if (listError) throw new Error("버킷 조회 실패: 서버 키와 연결을 확인하세요.");
const options = {
  public: true,
  fileSizeLimit: 5 * 1024 * 1024,
  allowedMimeTypes: ["image/png", "image/jpeg", "image/webp"],
};
const { error } = buckets.some(bucket => bucket.id === "images")
  ? await db.storage.updateBucket("images", options)
  : await db.storage.createBucket("images", options);
if (error) throw new Error("이미지 버킷 설정 실패: Supabase Storage 설정을 확인하세요.");
const { data, error: checkError } = await db.storage.getBucket("images");
if (checkError || !data?.public) throw new Error("공개 이미지 버킷 설정을 확인하지 못했습니다.");
console.log("images: public, max 5MB, PNG/JPEG/WebP; upload permissions unchanged");
