# HANDOFF — Blutheist (অবস্থা: সব কাজ সম্পন্ন)

## প্রজেক্ট
- **অ্যাপ:** Blutheist — Electron + React + TypeScript + zustand + Tailwind ডেস্কটপ মিউজিক প্লেয়ার (package.json নাম `bytune-desktop`, গান YouTube Music থেকে)।
- **গুরুত্বপূর্ণ ফাইল:** `src/components/Sidebar.tsx` (বাঁ "Your Library"), `src/lib/useSortable.ts` (ড্র্যাগ-সর্ট), `src/lib/spotify.ts`, `src/lib/spotifyLayout.ts` (Spotify প্লেলিস্টের পিন/ক্রম), `src/lib/savedImports.ts` (ইম্পোর্ট করা প্লেলিস্ট), `src/stores/library.ts` (নিজের প্লেলিস্ট, সিঙ্ক হয়), `electron/discord-rpc.ts` ও `src/lib/discordPresence.ts` (Discord)।
- **চালানো:** `npm install` → `npm run dev`; `npm run typecheck`; দ্রুত টেস্ট: `node scripts/with-test-temp.mjs node --test tests/<ফাইল>.test.mjs`।

## সতর্কতা
- Spotify প্লেলিস্টের পিন/ক্রম (`blutheist-spotify-layout`) ও ইম্পোর্ট তালিকা (`blutheist-saved-imports`) localStorage-এ, শুধু এই কম্পিউটারে, সিঙ্ক হয় না। কারণ `library` স্টোর সিঙ্ক/ব্যাকআপে বাঁধা; সেখানে ও মূল প্রসেসের `RENDERER_STORES`-এ হাত দেওয়া ঝুঁকিপূর্ণ।
- পিন করা সারি টানা যায় না, বাকিগুলো যায় (লাইব্রেরির নিজের প্লেলিস্টের মতোই)। ইম্পোর্ট করা সারি আপাতত টানা/পিন যায় না।
- এই পরিবেশে কিছু টেস্ট আগে থেকেই ফেল করত (`automix-interrupt`, `settings-view`, `library-view`, `spotify-view`-এর ১টি; jsdom/CSS-ইম্পোর্ট বিল্ড সমস্যা) — আসল zip-এও একই।
- **আসল অ্যাপে ড্র্যাগ/পিন, Discord ও Spotify এখনো লাইভ পরীক্ষা হয়নি**; শুধু টাইপ-চেক ও ইউনিট টেস্ট।

## ইতিহাস
- Discord Rich Presence: নিজস্ব Application ID (`1573610942950809600`), Settings-এ শুধু টগল; কভার না থাকলে `logo`; প্রোগ্রেস বার ঠিক (সেকেন্ড-টাইমস্ট্যাম্প, দৈর্ঘ্য জানা গেলে আবার পাঠানো)।
- সাইডবারে কানেক্টেড Spotify প্লেলিস্ট ও ইম্পোর্ট করা প্লেলিস্ট; ইম্পোর্ট ডান-ক্লিকে "Remove from your library"।
- **অনুরোধ:** "স্পটিফাইয়ের প্লেলিস্টগুলো মাউসে ধরে উপরে-নিচে করা (পজিশনিং) এবং নর্মাল প্লেলিস্টের মতো পিন করা।" — সব কাজ সম্পন্ন: পিন বোতাম ও ডান-ক্লিক মেনু, ড্র্যাগ-সর্ট, ক্রম/পিন মনে থাকে (`spotifyLayout.ts`, `Sidebar.tsx`, টেস্ট `spotify-layout.test.mjs`)।
- **অনুরোধ:** "Spotify লগইনে ইমেইলের কোড পেস্ট করার সাথে সাথে অ্যাপ মিনিমাইজ হয়ে যায়; ফুল উইন্ডোতেই থাকুক।" — `electron/spotify.ts`-এ `bringBack(parent)`: সাইন-ইন উইন্ডো বন্ধের আগে-পরে (আর ২০০ms পরে) মূল উইন্ডো restore+show+focus। কারণটা অনুমান (Windows বন্ধ হওয়া উইন্ডোর পর আগের অ্যাপ, মেইল/ব্রাউজার, সামনে আনে); Windows-এ লাইভ পরীক্ষা হয়নি, `tsc` এরর-মুক্ত। যদি এখনো মিনিমাইজ হয়: `electron/main.ts`-এ মূল উইন্ডোর `minimize` ইভেন্টে লগ বসিয়ে দেখো কে ডাকছে।
- **অনুরোধ:** "Spotify কানেক্ট করলে সব প্লেলিস্ট নিজে থেকে লাইব্রেরিতে থাকুক, ভেতরে 'Save to library' দিলে ডুপ্লিকেট হয় — এটা চাই না; ডান-ক্লিকে 'Remove from library' (শুধু লাইব্রেরি থেকে সরবে, Spotify পেজে থাকবে); সরানো প্লেলিস্টের পেজে 'Add to library' এলে চেপে ফেরানো যাবে।" — সম্পন্ন: `spotifyLayout.ts`-এ `hidden`, `hide(id)` (পিনও তোলে), `show(id)`; `Sidebar.tsx` hidden বাদ দেয় ও ডান-ক্লিকে "Remove from library"; `MatchedPlaylistView.tsx`-এ কানেক্টেড অ্যাকাউন্টের প্লেলিস্ট পেজে "Save to library" নেই, শুধু সরানোটাতে "Add to library"। Liked Songs ও ইম্পোর্ট করা প্লেলিস্টের "Save to library" আগের মতোই। টাইপ-চেক এরর-মুক্ত, `spotify-layout` টেস্ট ৬/৬ পাস; আসল অ্যাপে পরীক্ষা হয়নি।
