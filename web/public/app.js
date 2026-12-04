/* DayGlassBar landing page
   - bilingual EN/JA toggle (data-i18n attributes, persisted in localStorage)
   - OS detection to highlight the right download
   - live fetch of the latest GitHub Release so download links always reflect
     whatever GitHub Actions last published (no manual updates per release). */

'use strict';

const REPO = 'mu-777/dayglassbar';
const RELEASES_PAGE = `https://github.com/${REPO}/releases`;
// Single source of truth for the donation link (footer + FAQ).
const KOFI_URL = 'https://ko-fi.com/mu_777';

/* ---------------- i18n catalog ---------------- */
const I18N = {
  en: {
    'meta.description': "DayGlassBar is an ambient desktop app that shows the time left in your day as a thin bar that quietly drains at the edge of your screen. No numbers, no color changes, no alarms. Windows & macOS, free.",
    'nav.features': 'Features',
    'nav.how': 'How it works',
    'nav.download': 'Download',
    'nav.faq': 'FAQ',
    'nav.home': '← Back to DayGlassBar',
    'hero.badge': 'Free · Windows &amp; macOS',
    'hero.tagline': 'The rest of your day, in the corner of your eye.',
    'hero.sub': 'An ambient bar that lives at the edge of your screen and shows the time left in your day. No numbers, no colors changing, no alarms.',
    'hero.cta': 'Download',
    'hero.github': 'View on GitHub',
    'hero.version': 'Latest release',
    'hero.caption': 'Live demo: the fill is the time left in your day — hover expands it.',
    'how.title': 'How it works',
    'how.video.caption': 'Real screen recording — about 1 minute, with narration.',
    'how.video.play': 'Play video',
    'how.1.h': 'Set your day',
    'how.1.p': 'Pick the segment (e.g. 9:00–17:00) and which days are on. Breaks like lunch are greyed out.',
    'how.2.h': 'Catch it at a glance',
    'how.2.p': "A thin bar sits on your screen's edge and fills only the time remaining. As the day passes, the fill shrinks — that's it.",
    'how.3.h': 'Hover for detail',
    'how.3.p': "Rest the cursor on the bar and it widens to show start, end, now and time left — then slips back. It's always click-through, so it never steals your clicks.",
    'features.title': 'Features',
    'feat.ambient.h': 'Ambient by design',
    'feat.ambient.p': 'Lives at the edge of your screen — pin it to any side: top, bottom, left or right. No countdowns, no blinking, no notifications; only the fill length changes.',
    'feat.cal.h': 'Calendar integration',
    'feat.cal.p': 'Connect Google Calendar, or read classic Outlook locally. Events inside your day appear as colored bands; hover for the title.',
    'feat.through.h': 'Click-through &amp; always on top',
    'feat.through.p': 'Sits above everything but ignores the mouse — the work underneath is never blocked, even while expanded.',
    'download.title': 'Download',
    'download.sub': 'Latest release',
    'download.win.req': 'Windows 10 / 11 (64-bit)',
    'download.win.installer': 'Installer (.exe)',
    'download.win.portable': 'Portable (.exe)',
    'download.mac.req': 'Apple Silicon',
    'download.mac.dmg': 'Download (.dmg)',
    'download.unsigned.h': 'Opening the downloaded file shows a warning from your OS',
    'download.unsigned.why': 'DayGlassBar is a personal project by <a href="https://mu-777.dev/" rel="noopener" target="_blank">mu-777</a>, published for free, so it skips paid code signing (Windows) and Apple notarization (macOS, US$99/year). That is why the warning appears — the file isn’t damaged or harmful. The files are built automatically on GitHub from the source code published there.',
    'download.unsigned.win': '<b>Windows</b>: if “Windows protected your PC” appears, choose <b>More info</b> → <b>Run anyway</b>.',
    'download.unsigned.mac': '<b>macOS</b>: the first launch says <em>“DayGlassBar” is damaged and can’t be opened</em>. Move the app to <em>Applications</em>, run <code>xattr -cr /Applications/DayGlassBar.app</code> once in Terminal, then open it again.',
    'download.all': 'All releases &amp; release notes →',
    'dlmodal.title': 'Downloading — one step before first launch',
    'dlmodal.intro': "On first launch, macOS will say “DayGlassBar” is damaged and can't be opened. The file is fine — this is how macOS treats unsigned apps. Do this once:",
    'dlmodal.step1': 'Drag DayGlassBar into <em>Applications</em>',
    'dlmodal.step2': 'Run this once in Terminal:',
    'dlmodal.step3': 'Open it again — from then on it starts normally.',
    'dlmodal.copy': 'Copy',
    'dlmodal.copied': 'Copied!',
    'dlmodal.close': 'Got it',
    'faq.title': 'FAQ',
    'faq.q1': 'Does it turn red or blink as the day winds down?',
    'faq.a1': 'No. "Rush" cues are intentionally left out — only the fill length shrinks, and the color stays constant. The whole point is a nudge, not a nag.',
    'faq.q2': 'Is it a Pomodoro timer? Does it notify me?',
    'faq.a2': "No. Pomodoro, sounds and notifications are out of scope. It's a display-only tool for feeling how much of your day is left.",
    'faq.q3': 'Can it show my calendar?',
    'faq.a3': "Yes. Connect Google Calendar (OAuth), or read classic Outlook locally on Windows — each with its own on/off and color. Events inside your day appear as colored bands; hover to see the title. Outlook's cloud API is currently unsupported.",
    'faq.q4': "Will it work with my company's Outlook?",
    'faq.a4': 'Use the local connection with classic Outlook installed on that PC — no sign-in or admin approval needed, and it reads work-account events too. (The "new Outlook" / web-only setups aren\'t supported for local reading.)',
    'faq.q5': 'Can I subscribe to a public ICS calendar URL?',
    'faq.a5': "No. It was implemented once and removed: ICS feeds are cached by the provider for hours, so they can't follow mid-day changes fast enough.",
    'faq.q6': 'Is it free? What about my data?',
    'faq.a6': 'It’s free to download. Your settings live in a local JSON; calendar sign-in tokens are encrypted on your device and never included in exports. Events are only fetched for display — nothing is sent to a cloud of ours.',
    'faq.support': 'If you find it useful, a small tip on Ko-fi is hugely appreciated — but it’s completely optional. ♡',
    'faq.q7': 'When I open the downloaded file, Windows says “Windows protected your PC.” Is it safe to open?',
    'faq.a7': 'This warning appears for apps without a code signature that certifies the publisher, and for apps few people have run yet. DayGlassBar is a personal project by <a href="https://mu-777.dev/" rel="noopener" target="_blank">mu-777</a>, published for free, so it doesn’t use paid code signing. The files are built automatically on GitHub from the source code published there. To open it, choose “More info” → “Run anyway”.',
    'faq.q8': 'On my Mac, it says “DayGlassBar” is damaged and can’t be opened.',
    'faq.a8': 'The file isn’t damaged. macOS shows this for apps downloaded from the web that aren’t notarized by Apple. Notarization requires a paid Apple Developer membership (US$99/year), which this free personal project doesn’t have. Move the app to <em>Applications</em>, run <code>xattr -cr /Applications/DayGlassBar.app</code> once in Terminal, then open it again. From then on it starts normally.',
    'faq.q9': 'Is the Google Calendar connection safe?',
    'faq.a9': 'DayGlassBar has passed Google’s OAuth app verification. It reads your events read-only, never sends them off your device, and stores the sign-in token encrypted on your device. See the <a href="/privacy">Privacy Policy</a> for details.',
    'footer.tag': 'The rest of your day, in the corner of your eye.',
    'footer.support': 'Support me on Ko-fi',
    'footer.privacy': 'Privacy Policy',
    'footer.terms': 'Terms of Service',
    'privacy.meta': 'How DayGlassBar and this website handle your data.',
    'privacy.title': 'Privacy Policy',
    'privacy.updated': 'Last updated: December 1, 2026',
    'privacy.intro': 'DayGlassBar is a desktop app with an optional Google Calendar integration. This page covers both the desktop app and this website.',
    'privacy.app.h': 'The app',
    'privacy.app.1': 'With your explicit permission (Google sign-in), the app reads your Google Calendar events (read-only) to display them as colored time bands in the bar. It requests only the scopes it needs: basic account info (openid, email — used solely to show which account is connected in the settings screen) and read-only calendar access (calendar.events.readonly to read events, calendar.calendarlist.readonly to list your calendars so you can pick which ones to show).',
    'privacy.app.2': "Your settings are saved only in a local JSON file on your own device. The Google sign-in token is encrypted on your device via your OS's secure storage, and is never included when you export your settings.",
    'privacy.app.3': 'We do not operate a server. Fetched events are kept only in a short-lived in-memory cache — they are never written to disk and never sent anywhere outside your device — and the app itself has no analytics or tracking of its own.',
    'privacy.protect.h': 'How we protect your data',
    'privacy.protect.1': 'Encryption in transit: all communication between the app and Google (sign-in and the Google Calendar API) is encrypted with HTTPS (TLS).',
    'privacy.protect.2': 'Secure sign-in: you sign in on Google’s own sign-in page in your browser (OAuth 2.0), so the app never sees your Google password.',
    'privacy.protect.3': 'Encryption at rest: your Google refresh token, the connected account\'s email address, and your calendar selection are stored encrypted with your operating system\'s credential protection (Windows DPAPI / macOS Keychain), in a file kept separate from your settings. Short-lived access tokens are held only in memory.',
    'privacy.protect.4': 'Data minimization: the app requests read-only scopes only, and calendar events are held only in memory — never written to disk.',
    'privacy.protect.5': 'No server: we do not operate a server, so the developer never has access to your tokens or your calendar data.',
    'privacy.protect.6': 'Your part: the OS encryption protects this data under your OS user account, so please keep your computer and OS account secured (for example, with a sign-in password).',
    'privacy.retention.h': 'Data retention and deletion',
    'privacy.retention.1': 'Calendar events are kept in memory only while the app is running, are refreshed periodically, and are discarded when you quit the app.',
    'privacy.retention.2': 'Your Google token, account email, and calendar selection stay on your device until you disconnect. Clicking “Disconnect” next to Google in the app’s settings immediately deletes them from your device and also asks Google to revoke the app’s access.',
    'privacy.retention.3': 'Uninstalling with the Windows installer also removes the app’s data folder, including this file. On macOS, or with the Windows portable version, removing the app does not remove its data folder — click “Disconnect” first.',
    'privacy.retention.4': 'If revoking on Google’s side fails (for example, while offline), the app tells you so. In that case — or after uninstalling — you can revoke access anytime from your <a href="https://myaccount.google.com/connections" rel="noopener" target="_blank">Google Account’s third-party connections</a>. Because we never receive your data, there is nothing stored on our side to delete.',
    'privacy.google.h': 'Google user data and Limited Use',
    'privacy.google.1': 'DayGlassBar’s use of information received from Google APIs will adhere to the <a href="https://developers.google.com/terms/api-services-user-data-policy" rel="noopener" target="_blank">Google API Services User Data Policy</a>, including the Limited Use requirements.',
    'privacy.google.2': 'In plain terms: Google user data is used only for the user-facing feature described above — showing your events in the bar. It is never transferred, sold, or shared with third parties, never used for advertising, and never read by anyone other than you. The data never leaves your device, so no one else can access it.',
    'privacy.site.h': 'This website',
    'privacy.site.1': 'This website uses Cloudflare Web Analytics to see aggregate visit counts. It’s cookie-free and doesn’t track you individually — no personal data is collected here either.',
    'privacy.changes.h': 'Changes to this policy',
    'privacy.changes.1': 'If the app ever changes how it uses Google user data, we will update this policy first and prompt you to re-consent before the new use takes effect. Any update changes the “Last updated” date above.',
    'privacy.contact.h': 'Contact',
    'privacy.contact.p': 'Questions? <a href="https://github.com/mu-777/dayglassbar/issues" rel="noopener" target="_blank">Open an issue on GitHub</a>.',
    'terms.meta': 'Terms of service for the DayGlassBar desktop app and this website.',
    'terms.title': 'Terms of Service',
    'terms.updated': 'Last updated: July 15, 2026',
    'terms.intro': 'These terms apply to the DayGlassBar desktop app and to this website. By downloading or using the app, or by using this site, you agree to these terms. If you do not agree, please do not use the app or this site.',
    'terms.license.h': 'License and cost',
    'terms.license.1': 'DayGlassBar is free, open-source software released under the MIT License. You may use, copy, modify, and redistribute it under the terms of that license. The full license text is in the <a href="https://github.com/mu-777/dayglassbar/blob/master/LICENSE" rel="noopener" target="_blank">project repository</a>.',
    'terms.asis.h': 'No warranty',
    'terms.asis.1': 'The app and this website are provided “as is”, without warranty of any kind. To the maximum extent permitted by law — and as stated in the MIT License — the author is not liable for any damages arising from your use of, or inability to use, the app or this site.',
    'terms.use.h': 'Acceptable use',
    'terms.use.1': 'Use the app in compliance with applicable laws. If you enable the Google Calendar integration, you must also follow Google’s own terms. Do not use the app to abuse, disrupt, or gain unauthorized access to any third-party service.',
    'terms.google.h': 'Third-party services (Google Calendar)',
    'terms.google.1': 'The Google Calendar integration is optional and off by default. Your use of Google services through the app is also governed by <a href="https://policies.google.com/terms" rel="noopener" target="_blank">Google’s Terms of Service</a>. How DayGlassBar handles data received from Google APIs is described in our <a href="/privacy">Privacy Policy</a>, and adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy" rel="noopener" target="_blank">Google API Services User Data Policy</a>, including the Limited Use requirements.',
    'terms.donations.h': 'Donations',
    'terms.donations.1': 'The app is free. Donations via Ko-fi are voluntary and are not payment for the software or for any additional features. Donations are processed by Ko-fi under its own terms.',
    'terms.changes.h': 'Changes to these terms',
    'terms.changes.1': 'We may update these terms from time to time, and will update the “Last updated” date above when we do. Continued use of the app or this site after a change means you accept the updated terms.',
    'terms.law.h': 'Governing law',
    'terms.law.1': 'These terms are governed by the laws of Japan.',
    'terms.contact.h': 'Contact',
    'terms.contact.p': 'Questions? <a href="https://github.com/mu-777/dayglassbar/issues" rel="noopener" target="_blank">Open an issue on GitHub</a>.',
    // dynamic
    'dyn.os.win': 'for Windows',
    'dyn.os.mac': 'for macOS',
    'dyn.version': (tag) => `Latest version: ${tag}`,
    'dyn.noRelease': 'Builds are published on GitHub Releases.',
  },
  ja: {
    'meta.description': 'DayGlassBar は、一日の残り時間を画面の縁の細いバーで可視化するアンビエントなデスクトップアプリです。数字も色の変化もアラームもなし。Windows / macOS 対応・無料。',
    'nav.features': '特長',
    'nav.how': '使い方',
    'nav.download': 'ダウンロード',
    'nav.faq': 'FAQ',
    'nav.home': '← DayGlassBar に戻る',
    'hero.badge': '無料 · Windows / macOS',
    'hero.tagline': '一日の残りを、視界の端で。',
    'hero.sub': '画面の縁に常駐し、一日の残り時間を細いバーで可視化するアンビエントなデスクトップアプリ。数字も、色の変化も、アラームもありません。',
    'hero.cta': 'ダウンロード',
    'hero.github': 'GitHub を見る',
    'hero.version': '最新リリース',
    'hero.caption': '動作デモ: 塗り＝一日の残り時間。ホバーで拡大します。',
    'how.title': '使い方',
    'how.video.caption': '実際の画面の録画です（約1分・音声あり）。',
    'how.video.play': '動画を再生',
    'how.1.h': '一日を決める',
    'how.1.p': '区間（例: 9:00〜17:00）と有効な曜日を設定します。昼休みなどの休憩はグレーで表示されます。',
    'how.2.h': 'ひと目でわかる',
    'how.2.p': '画面の縁の細いバーが残り時間ぶんだけ塗られ、時間が経つと塗りが縮みます。それだけです。',
    'how.3.h': 'ホバーで詳細',
    'how.3.p': 'カーソルを留めるとバーが広がり、開始・終了・現在時刻と残り時間を表示。離すと細いバーに戻ります。常にクリックスルーなので、操作を奪いません。',
    'features.title': '特長',
    'feat.ambient.h': 'アンビエント設計',
    'feat.ambient.p': '画面の縁に常駐。上・下・左・右、どの辺にでも置けます。カウントダウンも点滅も通知もなし。変わるのは塗りの長さだけです。',
    'feat.cal.h': 'カレンダー連携',
    'feat.cal.p': 'Google カレンダー連携、またはクラシック Outlook をローカル読み取り。区間内の予定を色帯で表示し、ホバーでタイトルを表示します。',
    'feat.through.h': 'クリックスルー＆最前面',
    'feat.through.p': '常に最前面でもマウスは素通し。展開中でも、下の作業を一切邪魔しません。',
    'download.title': 'ダウンロード',
    'download.sub': '最新リリース',
    'download.win.req': 'Windows 10 / 11（64bit）',
    'download.win.installer': 'インストーラ (.exe)',
    'download.win.portable': 'ポータブル (.exe)',
    'download.mac.req': 'Apple Silicon',
    'download.mac.dmg': 'ダウンロード (.dmg)',
    'download.unsigned.h': 'ダウンロードしたファイルを開くと、OS の警告が出ます',
    'download.unsigned.why': 'DayGlassBar は <a href="https://mu-777.dev/" rel="noopener" target="_blank">mu-777</a> が個人で開発し、無料で公開しています。そのため、費用のかかるコード署名（Windows）や Apple の公証（macOS・年 99 ドル）をしていません。警告はこれが理由で出るもので、ファイルが壊れていたり危険なアプリだったりするわけではありません。配布しているファイルは、GitHub で公開しているソースコードから、GitHub 上で自動で作っています。',
    'download.unsigned.win': '<b>Windows</b>: 「Windows によって PC が保護されました」と出たら、<b>「詳細情報」</b>→<b>「実行」</b>を選んでください。',
    'download.unsigned.mac': '<b>macOS</b>: 初回起動時に「<em>“DayGlassBar”は壊れているため開けません</em>」と出ます。アプリを<em>アプリケーション</em>フォルダへ移したあと、ターミナルで <code>xattr -cr /Applications/DayGlassBar.app</code> を一度実行してから開き直してください。',
    'download.all': 'すべてのリリース・変更履歴 →',
    'dlmodal.title': 'ダウンロードを開始しました — 起動前に1つだけ',
    'dlmodal.intro': '初回起動時、macOS は「“DayGlassBar”は壊れているため開けません」と表示します。ファイルは壊れていません（未署名アプリに対する macOS の仕様です）。次を一度だけ行ってください:',
    'dlmodal.step1': 'DayGlassBar を<em>アプリケーション</em>フォルダへドラッグ',
    'dlmodal.step2': 'ターミナルで次を一度実行:',
    'dlmodal.step3': 'もう一度開く — 以後は普通に起動します。',
    'dlmodal.copy': 'コピー',
    'dlmodal.copied': 'コピーしました',
    'dlmodal.close': 'OK',
    'faq.title': 'よくある質問',
    'faq.q1': '時間が減ると赤くなったり点滅したりしますか？',
    'faq.a1': 'しません。「急かす」表現は意図的に排しています。変わるのは塗りの長さだけで、色は一定です。狙いは「そっと気づかせる、急かさない」ことです。',
    'faq.q2': 'ポモドーロタイマーですか？通知は出ますか？',
    'faq.a2': 'いいえ。ポモドーロ・音・通知はスコープ外です。これは「残量を感じる」ための表示専用ツールです。',
    'faq.q3': 'カレンダーを表示できますか？',
    'faq.a3': 'はい。Google カレンダー（OAuth）連携、または Windows でクラシック Outlook をローカル読み取りできます。それぞれ表示オン/オフと色を設定でき、区間内の予定は色帯で表示・ホバーでタイトルを表示します。Outlook のクラウド API は現在未対応です。',
    'faq.q4': '会社の Outlook（企業アカウント）でも使えますか？',
    'faq.a4': 'その PC にクラシック Outlook が入っていれば「ローカル」接続をご利用ください。サインインや管理者承認は不要で、職場アカウントの予定も読めます。（「新しい Outlook」/ Web 版のみの環境ではローカル読み取りはできません。）',
    'faq.q5': '公開 ICS（カレンダーの公開URL）を購読できますか？',
    'faq.a5': 'いいえ。一度実装しましたが外しました。ICS フィードは提供側で数時間キャッシュされ、日中の予定変更に十分速く追従できないためです。',
    'faq.q6': '無料ですか？データはどう扱われますか？',
    'faq.a6': '無料でダウンロードできます。設定はローカルの JSON に保存され、カレンダーのサインイン情報は端末内で暗号化され、エクスポートには一切含まれません。予定は表示のために取得するだけで、当方のクラウドには何も送りません。',
    'faq.support': '気に入っていただけたら、Ko-fi での少額の支援をいただけると嬉しいです（任意です）。 ♡',
    'faq.q7': 'ダウンロードしたファイルを開くと「Windows によって PC が保護されました」と出ます。開いても大丈夫ですか？',
    'faq.a7': 'この警告は、配布元を証明する「コード署名」がないアプリや、まだ使う人の少ないアプリに出るものです。DayGlassBar は <a href="https://mu-777.dev/" rel="noopener" target="_blank">mu-777</a> が個人で開発し、無料で公開しているため、費用のかかるコード署名をしていません。配布しているファイルは、GitHub で公開しているソースコードから、GitHub 上で自動で作っています。開くときは「詳細情報」→「実行」を選んでください。',
    'faq.q8': 'Mac で「“DayGlassBar”は壊れているため開けません」と出ます。',
    'faq.a8': 'ファイルは壊れていません。Apple の公証を受けていない、Web からダウンロードしたアプリに macOS が出す表示です。公証には年 99 ドルの Apple Developer Program への登録が必要で、個人で無料公開している DayGlassBar は登録していません。アプリを<em>アプリケーション</em>フォルダへ移し、ターミナルで <code>xattr -cr /Applications/DayGlassBar.app</code> を一度実行してから開き直してください。以後は普通に起動します。',
    'faq.q9': 'Google カレンダー連携は安全ですか？',
    'faq.a9': 'DayGlassBar は Google の OAuth アプリ審査を通過しています。予定は読み取り専用で取得し、端末の外には送りません。サインイン情報は端末内で暗号化して保存します。詳しくは<a href="/privacy">プライバシーポリシー</a>をご覧ください。',
    'footer.tag': '一日の残りを、視界の端で。',
    'footer.support': 'Ko-fi で支援する',
    'footer.privacy': 'プライバシーポリシー',
    'footer.terms': '利用規約',
    'privacy.meta': 'DayGlassBar 本体とこのサイトでのデータの扱いについて。',
    'privacy.title': 'プライバシーポリシー',
    'privacy.updated': '最終更新日: 2026年12月1日',
    'privacy.intro': 'DayGlassBar は Google カレンダー連携（任意）を備えたデスクトップアプリです。このページでは、アプリ本体とこのサイト自体の両方について説明します。',
    'privacy.app.h': 'アプリ本体について',
    'privacy.app.1': 'ご本人の明示的な許可（Google サインイン）のもとで、アプリは Google カレンダーの予定（読み取り専用）を取得し、バー上の色帯として表示するためだけに使います。要求するスコープは必要最小限で、基本的なアカウント情報（openid・email。設定画面でどのアカウントに接続中かを表示するためだけに使用）と、読み取り専用のカレンダーアクセス（予定を読む calendar.events.readonly と、表示するカレンダーを選ぶための一覧取得 calendar.calendarlist.readonly）のみです。',
    'privacy.app.2': '設定はお使いの端末のローカル JSON ファイルにのみ保存されます。Google サインインのトークンは端末内で OS 標準の暗号化により保護され、設定のエクスポートには含まれません。',
    'privacy.app.3': '当方はサーバーを運用していません。取得した予定はメモリ上の短期キャッシュにのみ保持され、ディスクに書き込まれることも端末の外に送信されることもありません。アプリ本体に独自の分析・追跡機能もありません。',
    'privacy.protect.h': 'データの保護',
    'privacy.protect.1': '通信の暗号化: アプリと Google の間の通信（サインインと Google Calendar API）はすべて HTTPS（TLS）で暗号化されます。',
    'privacy.protect.2': '安全なサインイン: サインインはブラウザ上の Google 公式のサインイン画面（OAuth 2.0）で行うため、アプリが Google のパスワードを見ることはありません。',
    'privacy.protect.3': '保存時の暗号化: Google のリフレッシュトークン、接続中アカウントのメールアドレス、表示するカレンダーの選択は、OS の資格情報保護（Windows は DPAPI／macOS は Keychain）で暗号化し、設定とは別のファイルに保存します。有効期限の短いアクセストークンはメモリ上にのみ保持します。',
    'privacy.protect.4': 'データの最小化: 要求するスコープは読み取り専用のみで、予定はメモリ上にのみ保持し、ディスクには書き込みません。',
    'privacy.protect.5': 'サーバーなし: 当方はサーバーを運用していないため、開発者がトークンや予定データにアクセスすることはありません。',
    'privacy.protect.6': 'ご利用者にお願いすること: OS による暗号化はご自身の OS ユーザーアカウントのもとでデータを保護するものです。端末と OS アカウントの安全（サインインパスワードの設定など）を保ってください。',
    'privacy.retention.h': 'データの保持と削除',
    'privacy.retention.1': '予定はアプリの実行中のみメモリ上に保持して定期的に更新し、アプリを終了すると破棄されます。',
    'privacy.retention.2': 'Google のトークン・アカウントのメールアドレス・カレンダーの選択は、連携を解除するまで端末内に保持されます。アプリの設定画面で Google の「接続を解除」をクリックすると、端末から直ちに削除し、あわせて Google 側でのアクセス許可の取り消しも行います。',
    'privacy.retention.3': 'Windows のインストーラー版はアンインストール時にアプリのデータフォルダ（このファイルを含む）も削除します。macOS や Windows のポータブル版では、アプリを削除してもデータフォルダは残るため、先に「接続を解除」をクリックしてください。',
    'privacy.retention.4': 'オフライン時など Google 側での取り消しに失敗した場合は、アプリがその旨を表示します。その場合やアンインストール後は、<a href="https://myaccount.google.com/connections" rel="noopener" target="_blank">Google アカウントのサードパーティ接続</a>からいつでも取り消せます。当方はデータを一切受け取っていないため、当方側に削除すべきデータはありません。',
    'privacy.google.h': 'Google ユーザーデータと Limited Use（限定利用）',
    'privacy.google.1': 'DayGlassBar による Google API から受け取った情報の利用は、Limited Use（限定利用）要件を含む <a href="https://developers.google.com/terms/api-services-user-data-policy" rel="noopener" target="_blank">Google API Services User Data Policy</a> を遵守します。',
    'privacy.google.2': '具体的には、Google ユーザーデータは上記のユーザー向け機能（予定をバーに色帯として表示すること）にのみ使用します。第三者への譲渡・販売・共有は行わず、広告目的にも使用せず、ご本人以外の人間が読むこともありません。データは端末の外に出ないため、他者がアクセスすることはできません。',
    'privacy.site.h': 'このサイトについて',
    'privacy.site.1': 'このサイトでは、訪問数の集計に Cloudflare Web Analytics を利用しています。Cookie を使わず個人を特定する追跡は行わないため、ここでも個人データは収集していません。',
    'privacy.changes.h': 'このポリシーの変更',
    'privacy.changes.1': 'アプリによる Google ユーザーデータの使い方を変更する場合は、先にこのポリシーを更新し、新しい用途でデータを使う前に改めて同意をお願いします。更新時は冒頭の「最終更新日」を変更します。',
    'privacy.contact.h': 'お問い合わせ',
    'privacy.contact.p': 'ご質問は <a href="https://github.com/mu-777/dayglassbar/issues" rel="noopener" target="_blank">GitHub の Issue</a> でお願いします。',
    'terms.meta': 'DayGlassBar 本体とこのサイトの利用規約。',
    'terms.title': '利用規約',
    'terms.updated': '最終更新日: 2026年7月15日',
    'terms.intro': '本規約は、デスクトップアプリ DayGlassBar 本体とこのサイトに適用されます。アプリのダウンロード・利用、またはこのサイトの利用をもって、本規約に同意したものとみなします。同意いただけない場合は、アプリおよびこのサイトの利用をお控えください。',
    'terms.license.h': 'ライセンスと料金',
    'terms.license.1': 'DayGlassBar は MIT ライセンスで公開されている無料のオープンソースソフトウェアです。同ライセンスの条件のもとで、利用・複製・改変・再配布ができます。ライセンス全文は<a href="https://github.com/mu-777/dayglassbar/blob/master/LICENSE" rel="noopener" target="_blank">リポジトリ</a>にあります。',
    'terms.asis.h': '無保証',
    'terms.asis.1': 'アプリおよびこのサイトは「現状のまま」提供され、いかなる保証もありません。法令で認められる最大限の範囲で（MIT ライセンスの定めのとおり）、作者はアプリまたはこのサイトの利用・利用不能から生じるいかなる損害についても責任を負いません。',
    'terms.use.h': '利用にあたって',
    'terms.use.1': 'アプリは適用される法令に従って利用してください。Google カレンダー連携を有効にする場合は、Google 自身の規約にも従ってください。第三者のサービスへの不正アクセス・妨害・濫用のためにアプリを使わないでください。',
    'terms.google.h': '第三者サービス（Google カレンダー）',
    'terms.google.1': 'Google カレンダー連携は任意の機能で、既定では無効です。アプリを通じた Google サービスの利用には <a href="https://policies.google.com/terms" rel="noopener" target="_blank">Google の利用規約</a>も適用されます。DayGlassBar が Google API から受け取ったデータの扱いは<a href="/privacy">プライバシーポリシー</a>に記載のとおりで、Limited Use（限定利用）要件を含む <a href="https://developers.google.com/terms/api-services-user-data-policy" rel="noopener" target="_blank">Google API Services User Data Policy</a> を遵守します。',
    'terms.donations.h': '寄付について',
    'terms.donations.1': 'アプリは無料です。Ko-fi を通じた寄付は任意のものであり、ソフトウェアや追加機能の対価ではありません。寄付の決済は Ko-fi 自身の規約に基づき Ko-fi が処理します。',
    'terms.changes.h': '規約の変更',
    'terms.changes.1': '本規約は必要に応じて改定されることがあり、その際は冒頭の「最終更新日」を更新します。変更後もアプリまたはこのサイトの利用を続けた場合、変更後の規約に同意したものとみなします。',
    'terms.law.h': '準拠法',
    'terms.law.1': '本規約は日本法に準拠します。',
    'terms.contact.h': 'お問い合わせ',
    'terms.contact.p': 'ご質問は <a href="https://github.com/mu-777/dayglassbar/issues" rel="noopener" target="_blank">GitHub の Issue</a> でお願いします。',
    // dynamic
    'dyn.os.win': 'Windows 用',
    'dyn.os.mac': 'macOS 用',
    'dyn.version': (tag) => `最新版: ${tag}`,
    'dyn.noRelease': 'ビルドは GitHub Releases で配布しています。',
  },
};

/* ---------------- state ---------------- */
const state = {
  lang: 'en',
  os: 'other',
  release: null, // { tag, win, winPortable, mac } or null
};

/* ---------------- i18n apply ---------------- */
function t(key) {
  const v = (I18N[state.lang] && I18N[state.lang][key]);
  return v != null ? v : (I18N.en[key] != null ? I18N.en[key] : key);
}

function applyLang(lang) {
  state.lang = I18N[lang] ? lang : 'en';
  document.documentElement.setAttribute('lang', state.lang);
  document.documentElement.setAttribute('data-lang', state.lang);

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const str = t(el.getAttribute('data-i18n'));
    if (typeof str !== 'string') return;
    if (el.tagName === 'META') el.setAttribute('content', str);
    else el.innerHTML = str;
  });

  // language toggle shows the *other* language
  const toggle = document.getElementById('langToggle');
  if (toggle) toggle.textContent = state.lang === 'en' ? '日本語' : 'English';

  renderDynamic();
  renderHowVideo();
  try { localStorage.setItem('dgb-lang', state.lang); } catch (_) {}
}

/* ---------------- How-it-works video ----------------
   One narrated recording per language (assets/video/demo-<lang>.mp4 + demo-<lang>-poster.jpg).
   No autoplay, and nothing downloads until the visitor presses play: the <video> has no src
   (only a poster) until then. Don't rely on preload="none" alone — Chromium fetches after
   load() when src changes (e.g. on the language toggle). */
function videoSrc() { return `assets/video/demo-${state.lang}.mp4`; }

// Back to the "not started" state: poster in the current language, no src, our play button.
function resetHowVideo() {
  const video = document.getElementById('howVideo');
  const play = document.getElementById('howVideoPlay');
  if (!video) return;
  if (video.hasAttribute('src')) {
    video.pause();
    video.removeAttribute('src');
    video.load(); // empty source → nothing to fetch
  }
  video.removeAttribute('controls');
  video.setAttribute('poster', `assets/video/demo-${state.lang}-poster.jpg`);
  if (play) play.classList.remove('is-hidden');
}

function renderHowVideo() {
  const video = document.getElementById('howVideo');
  if (!video) return;
  // A playing/paused video in the old language is reset to the new language's poster.
  const src = video.getAttribute('src');
  if (!src || src !== videoSrc()) resetHowVideo();
  const play = document.getElementById('howVideoPlay');
  if (play) play.setAttribute('aria-label', t('how.video.play'));
}

function setupHowVideo() {
  const video = document.getElementById('howVideo');
  const play = document.getElementById('howVideoPlay');
  if (!video || !play) return;
  const start = () => {
    if (video.getAttribute('src') !== videoSrc()) video.setAttribute('src', videoSrc());
    video.setAttribute('controls', '');
    play.classList.add('is-hidden');
    video.play().catch(() => { video.setAttribute('controls', ''); });
  };
  play.addEventListener('click', start);
  // Clicking the poster itself also starts it (before controls exist there is nothing else to click).
  video.addEventListener('click', () => { if (!video.hasAttribute('src')) start(); });
  video.addEventListener('ended', resetHowVideo);
}

/* Dynamic (version + OS labels) — re-rendered on language change too. */
function renderDynamic() {
  const heroOs = document.getElementById('heroOs');
  if (heroOs) heroOs.textContent = state.os === 'win' ? t('dyn.os.win') : state.os === 'mac' ? t('dyn.os.mac') : '';

  const heroVersion = document.getElementById('heroVersion');
  const dlVersion = document.getElementById('downloadVersion');
  if (state.release && state.release.tag) {
    if (heroVersion) heroVersion.textContent = state.release.tag;
    if (dlVersion) dlVersion.textContent = I18N[state.lang]['dyn.version'](state.release.tag);
  } else if (state.release === false) {
    // fetch failed / no release yet
    if (heroVersion) heroVersion.textContent = t('hero.version');
    if (dlVersion) dlVersion.textContent = t('dyn.noRelease');
  }
}

/* ---------------- OS detection ---------------- */
function detectOS() {
  const ua = navigator.userAgent || '';
  const plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  if (/mac/i.test(plat) || /Mac OS X/i.test(ua)) return 'mac';
  if (/win/i.test(plat) || /Windows/i.test(ua)) return 'win';
  return 'other';
}

function highlightOS() {
  const map = { win: 'dlWindows', mac: 'dlMac' };
  const id = map[state.os];
  if (id) { const card = document.getElementById(id); if (card) card.classList.add('is-current'); }
}

/* ---------------- GitHub release ---------------- */
function pickAssets(assets) {
  const lc = (a) => (a.name || '').toLowerCase();
  const exes = assets.filter((a) => lc(a).endsWith('.exe'));
  const installer = exes.find((a) => /setup/i.test(a.name)) || exes[0] || null;
  const portable = exes.find((a) => a !== installer) || null;
  const dmg = assets.find((a) => lc(a).endsWith('.dmg')) || null;
  return { installer, portable, dmg };
}

function setHref(id, url) {
  const el = document.getElementById(id);
  if (el && url) el.setAttribute('href', url);
}

async function loadRelease() {
  try {
    // Cap the request so a wedged connection can't leave the version/labels in limbo;
    // browsers without AbortSignal.timeout (pre-2022) just skip the cap.
    const timeoutSignal = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(10000) : undefined;
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: timeoutSignal,
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    const a = pickAssets(data.assets || []);

    state.release = {
      tag: data.tag_name || data.name || '',
      installer: a.installer && a.installer.browser_download_url,
      portable: a.portable && a.portable.browser_download_url,
      dmg: a.dmg && a.dmg.browser_download_url,
    };

    if (state.release.installer) setHref('winInstaller', state.release.installer);
    if (state.release.portable) setHref('winPortable', state.release.portable);
    if (state.release.dmg) setHref('macDmg', state.release.dmg);

    // The hero CTA deliberately stays "#download" (no direct .exe/.dmg link): users must
    // pass the Download section's unsigned-app notice before getting the file.
  } catch (e) {
    // No release yet (404) or rate-limited (403): fall back to the Releases page.
    state.release = false;
    ['winInstaller', 'winPortable', 'macDmg'].forEach((id) => setHref(id, RELEASES_PAGE));
  }
  renderDynamic();
}

/* ---------------- macOS download modal ----------------
   Shown the instant the Download section's macOS (.dmg) button is clicked,
   so the Gatekeeper workaround is seen right when it's needed. Never blocks
   the download itself. (The hero CTA only scrolls to #download.) */
function setupMacDlModal() {
  const dialog = document.getElementById('macDlDialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  const onDownloadClick = (e) => {
    const href = e.currentTarget.getAttribute('href') || '';
    if (/\.dmg$/i.test(href)) dialog.showModal();
  };
  ['macDmg'].forEach((id) => {
    const link = document.getElementById(id);
    if (link) link.addEventListener('click', onDownloadClick);
  });

  const closeBtn = document.getElementById('macDlClose');
  if (closeBtn) closeBtn.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  const copyBtn = document.getElementById('macDlCopy');
  const cmd = document.getElementById('macDlCmd');
  if (copyBtn && cmd) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(cmd.textContent);
        copyBtn.textContent = t('dlmodal.copied');
        setTimeout(() => { copyBtn.textContent = t('dlmodal.copy'); }, 2000);
      } catch (_) { /* no clipboard access — silently skip */ }
    });
  }
}

/* ---------------- init ---------------- */
function init() {
  // language: saved → browser → English
  let lang = 'en';
  try { lang = localStorage.getItem('dgb-lang') || ''; } catch (_) {}
  if (!lang) lang = /^ja/i.test(navigator.language || '') ? 'ja' : 'en';

  state.os = detectOS();

  applyLang(lang);
  highlightOS();

  const toggle = document.getElementById('langToggle');
  if (toggle) toggle.addEventListener('click', () => applyLang(state.lang === 'en' ? 'ja' : 'en'));

  const yr = document.getElementById('year');
  if (yr) yr.textContent = String(new Date().getFullYear());

  // Donation links (footer + FAQ) all point at the one Ko-fi URL.
  ['footerSupport', 'faqSupport'].forEach((id) => setHref(id, KOFI_URL));

  setupMacDlModal();
  setupHowVideo();

  loadRelease();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
