# Generates the four StepCut projects (long/short x en/ja) for the DayGlassBar explainer.
# Writes dayglassbar-{long,short}-{en,ja}.stepcut.json into the work dir (DGB_VIDEO_WORK, default ./work),
# next to clean/ (masked recordings) and img/ (title/outro cards) that the projects reference.
# Clip timings below are SOURCE times in clean/<lang>-<scene>.mp4 — re-check them after re-recording
# (README.md "6. タイミングの見直し"). Edit this script, not the generated JSON.
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.environ.get("DGB_VIDEO_WORK") or os.path.join(HERE, "work")

T = {
  'en': {
    'voice': 'en-US-JennyNeural', 'font': 'Segoe UI', 'title_len': 6.2, 'outro_len': 9.4, 's_title_len': 5.6, 's_outro_len': 4.2,
    'title': "DayGlassBar shows the time left in your day as a thin bar at the edge of your screen.",
    'hook_c': "It sits quietly at the edge of your screen while you work.",
    'hook_s': "It sits quietly at the edge of your screen while you work.",
    'anat_c': "The filled part is the time left in today's working hours.\nBreaks show in gray; calendar events are tinted.",
    'anat_s': "The filled part is the time left in today's working hours. The faint part above it has already passed. Lunch breaks show in gray, and your calendar events are tinted in.",
    'lbl_past': "Already passed", 'lbl_break': "Lunch break", 'lbl_event': "Calendar event",
    'tl_c': "As the day goes on, the bar drains from the top.\nNo numbers, no color changes, no alarms.",
    'tl_s1': "As the day goes on, the bar slowly drains from the top. Here, a whole workday passes in about twenty seconds.",
    'tl_s2': "The color never changes, and nothing ever alerts you. You just glance at it.",
    'hv_c': "Hover over it to see the details.",
    'hv_s': "Hover over the bar, and it expands to show the time left, when your day ends, and the titles of your events.",
    'ct_c': "Clicks and scrolling pass right through it.",
    'ct_s': "It never gets in the way. Clicks and scrolling pass right through to the window behind it.",
    'tray_c': "Open Settings from the tray icon.",
    'tray_s': "Settings are one click away in the tray.",
    'hours_c': "Set your hours and breaks for each day of the week.",
    'hours_s1': "Set your working hours and breaks for each day of the week.",
    'hours_s2': "Save, and the bar updates right away.",
    'app_c': "Choose the edge, thickness and colors.",
    'app_s1': "You can also choose which edge of the screen it sits on, how thick it is, and its colors.",
    'app_s2': "Move it to the bottom, and it follows instantly.",
    'hide_c': "Need a break from it? Hide it until tomorrow.",
    'hide_s': "Need a break from it? Hide it until tomorrow from the tray. One more click brings it back.",
    'outro_s': "DayGlassBar is free for Windows and macOS. Get it at day glass bar dot m u seven seven seven dot dev.",
    # short version
    's_title': "DayGlassBar: the time left in your day, at the edge of your screen.",
    's_anat_c': "A thin bar shows what's left of your workday.\nBreaks in gray, calendar events tinted.",
    's_anat_s': "A thin bar shows what's left of your workday, with breaks and calendar events.",
    's_tl_c': "It drains as the day goes on. No numbers, no alarms.",
    's_tl_s': "It drains as the day goes on. No numbers, no alarms.",
    's_hv_c': "Hover for details. Clicks pass right through.",
    's_hv_s': "Hover to see the time left and your event titles. Clicks pass right through.",
    's_app_c': "Set your hours, edge, thickness and colors.",
    's_app_s': "Set your hours, the edge, thickness and colors in Settings.",
    's_outro_s': "Free for Windows and macOS.",
  },
  'ja': {
    'voice': 'ja-JP-NanamiNeural', 'font': 'Yu Gothic UI', 'title_len': 8.2, 'outro_len': 6.6, 's_title_len': 6.9, 's_outro_len': 5.4,
    'title': "DayGlassBar は、一日の残り時間を画面の縁に細いバーで表示するアプリです。",
    'hook_c': "作業中の画面の縁に、静かに常駐します。",
    'hook_s': "作業中の画面の縁に、静かに常駐します。",
    'anat_c': "塗られた部分が、今日の稼働時間の残りです。\n休憩はグレー、カレンダーの予定は色付きで表示されます。",
    'anat_s': "塗られた部分が、今日の稼働時間の残りです。上の薄い部分は、もう過ぎた時間。昼休憩はグレー、カレンダーの予定は色付きで表示されます。",
    'lbl_past': "過ぎた時間", 'lbl_break': "昼休憩", 'lbl_event': "カレンダーの予定",
    'tl_c': "時間が経つにつれて、バーは上から減っていきます。\n数字も、色の変化も、アラームもありません。",
    'tl_s1': "時間が経つにつれて、バーは上から少しずつ減っていきます。ここでは、まる一日を約二十秒で早送りしています。",
    'tl_s2': "色が変わったり、通知で急かしたりはしません。ちらっと見るだけです。",
    'hv_c': "マウスを乗せると、詳細が見られます。",
    'hv_s': "バーにマウスを乗せると幅が広がり、残り時間や終了時刻、予定のタイトルが表示されます。",
    'ct_c': "クリックやスクロールは、そのまま下のウィンドウに届きます。",
    'ct_s': "作業の邪魔はしません。クリックやスクロールは、そのまま後ろのウィンドウに届きます。",
    'tray_c': "設定はタスクトレイのアイコンから開きます。",
    'tray_s': "設定は、タスクトレイのアイコンから開けます。",
    'hours_c': "曜日ごとに、稼働時間と休憩を設定できます。",
    'hours_s1': "曜日ごとに、稼働時間と休憩を設定できます。",
    'hours_s2': "保存すると、すぐにバーに反映されます。",
    'app_c': "表示する辺・太さ・色も選べます。",
    'app_s1': "バーを表示する画面の辺や、太さ、色も選べます。",
    'app_s2': "下に変えると、その場でバーが移動します。",
    'hide_c': "一時的に消したいときは、翌日まで非表示にできます。",
    'hide_s': "一時的に消したいときは、トレイから翌日まで非表示にできます。もう一度押せば、すぐに戻ります。",
    'outro_s': "DayGlassBar は、Windows と macOS で無料で使えます。",
    's_title': "DayGlassBar。一日の残り時間を、画面の縁に。",
    's_anat_c': "細いバーが、今日の稼働時間の残りを表示します。\n休憩はグレー、予定は色付き。",
    's_anat_s': "細いバーが、今日の稼働時間の残りを、休憩や予定と一緒に表示します。",
    's_tl_c': "時間とともに減っていくだけ。数字もアラームもありません。",
    's_tl_s': "時間とともに減っていくだけ。数字もアラームもありません。",
    's_hv_c': "マウスを乗せると詳細表示。クリックは素通しします。",
    's_hv_s': "マウスを乗せると、残り時間や予定のタイトルが見られます。クリックはそのまま後ろに届きます。",
    's_app_c': "稼働時間、表示する辺、太さ、色を設定できます。",
    's_app_s': "稼働時間や、表示する辺、太さ、色は設定から変えられます。",
    's_outro_s': "Windows と macOS で、無料で使えます。",
  },
}

FULL = {"top": 0, "right": 0, "bottom": 0, "left": 0}
TRAY_ZOOM = {"x": 1280, "y": 720, "w": 1280, "h": 720}
HOVER_TOP = {"x": 1600, "y": 0, "w": 960, "h": 540}
HOVER_LOW = {"x": 1600, "y": 600, "w": 960, "h": 540}
MON_ROW = {"x": 452, "y": 520, "w": 1280, "h": 720}
APPEARANCE = {"x": 452, "y": 160, "w": 1280, "h": 720}
ARROW = {"color": "#1E1F22", "width": 12}
LABEL = {"size": 60}


def seg(a, b):
    return [{"in": a, "out": b}]


def labels(t, start):
    out = []
    for y, key in ((135, 'lbl_past'), (522, 'lbl_break'), (821, 'lbl_event')):
        out.append({"type": "text", "start": start, "rect": {"x": 1560, "y": y - 50, "w": 820, "h": 100}, "text": t[key], "enter": "fade", "style": LABEL})
        out.append({"type": "arrow", "start": start, "from": {"x": 2400, "y": y}, "to": {"x": 2500, "y": y}, "enter": "fade", "style": ARROW})
    return out


def base(lang, sources):
    t = T[lang]
    return {
        "format": "stepcut.project", "version": 1,
        "output": {"width": 1920, "height": 1080, "fps": 30, "quality": "high", "srt": True},
        "styles": {"caption": {"font": t['font'], "size": 40}, "text": {"font": t['font']}},
        "speech": {"engine": "azure", "voice": t['voice'], "startOffset": 0.4},
        "sources": sources,
        **({"dictionary": [{"from": "縁", "to": "ふち"}]} if lang == "ja" else {}),
    }


def sources(lang):
    return [{"id": s, "path": f"clean/{lang}-{s}.mp4"} for s in ("hook", "timelapse", "hover", "settings", "hide")] + [
        {"id": "title", "path": f"img/title-{lang}.png"}, {"id": "outro", "path": f"img/outro-{lang}.png"}]


def long_project(lang):
    t = T[lang]
    p = base(lang, sources(lang))
    p["steps"] = [
        {"id": "title", "source": "title", "segments": seg(0, t['title_len']), "layout": {"margin": FULL, "shadow": False}, "fadeIn": 0.6,
         "speech": {"text": t['title']}},
        {"id": "hook", "source": "hook", "segments": seg(0, 7), "caption": {"text": t['hook_c']}, "speech": {"text": t['hook_s']}},
        {"id": "anatomy", "source": "hook", "segments": seg(7, 21.4), "caption": {"text": t['anat_c']}, "speech": {"text": t['anat_s']},
         "shapes": labels(t, 0.6)},
        {"id": "timelapse", "source": "timelapse", "segments": seg(0, 141.4), "speed": 6, "caption": {"text": t['tl_c']},
         "speech": [{"text": t['tl_s1']}, {"start": 12.5, "text": t['tl_s2']}]},
        {"id": "hover", "source": "hover", "segments": seg(2.5, 13.5), "caption": {"text": t['hv_c']}, "speech": {"text": t['hv_s']},
         "zooms": [{"start": 3.0, "end": 10.0, "hold": False, "keys": [
             {"t": 3.0, "rect": HOVER_TOP}, {"t": 6.0, "rect": HOVER_TOP}, {"t": 9.5, "rect": HOVER_LOW}]}]},
        {"id": "click-through", "source": "hover", "segments": seg(13.5, 22), "caption": {"text": t['ct_c']}, "speech": {"text": t['ct_s']}},
        {"id": "open-settings", "source": "settings", "segments": seg(4.5, 10.5), "caption": {"text": t['tray_c']}, "speech": {"text": t['tray_s']},
         "zooms": [{"start": 1.5, "end": 5.2, "hold": False, "keys": [{"t": 1.5, "rect": TRAY_ZOOM}]}]},
        {"id": "hours", "source": "settings", "segments": seg(10.5, 20), "caption": {"text": t['hours_c']},
         "speech": [{"text": t['hours_s1']}, {"start": 6.3, "text": t['hours_s2']}],
         "zooms": [{"start": 1.8, "end": 5.8, "hold": False, "keys": [{"t": 1.8, "rect": MON_ROW}]}]},
        {"id": "appearance", "source": "settings", "segments": seg(20, 41.6), "caption": {"text": t['app_c']},
         "speech": [{"text": t['app_s1']}, {"start": 13.0, "text": t['app_s2']}],
         "zooms": [{"start": 3.8, "end": 12.2, "hold": False, "keys": [{"t": 3.8, "rect": APPEARANCE}]}]},
        {"id": "hide", "source": "hide", "segments": seg(5, 23), "caption": {"text": t['hide_c']}, "speech": {"text": t['hide_s']},
         "zooms": [{"start": 1.5, "end": 15.5, "hold": False, "keys": [{"t": 1.5, "rect": TRAY_ZOOM}]}]},
        {"id": "outro", "source": "outro", "segments": seg(0, t['outro_len']), "layout": {"margin": FULL, "shadow": False}, "fadeOut": 1.2,
         "speech": {"text": t['outro_s']}},
    ]
    return p


def short_project(lang):
    t = T[lang]
    p = base(lang, sources(lang))
    p["steps"] = [
        {"id": "title", "source": "title", "segments": seg(0, t['s_title_len']), "layout": {"margin": FULL, "shadow": False}, "fadeIn": 0.5,
         "speech": {"text": t['s_title']}},
        {"id": "anatomy", "source": "hook", "segments": seg(2, 10), "caption": {"text": t['s_anat_c']}, "speech": {"text": t['s_anat_s']},
         "shapes": labels(t, 0.4)},
        {"id": "timelapse", "source": "timelapse", "segments": seg(0, 141.4), "speed": 10, "caption": {"text": t['s_tl_c']}, "speech": {"text": t['s_tl_s']}},
        {"id": "hover", "source": "hover", "segments": seg(3, 17.5), "speed": 1.3, "caption": {"text": t['s_hv_c']}, "speech": {"text": t['s_hv_s']},
         "zooms": [{"start": 2.0, "end": 7.0, "hold": False, "keys": [{"t": 2.0, "rect": HOVER_TOP}, {"t": 4.0, "rect": HOVER_TOP}, {"t": 6.8, "rect": HOVER_LOW}]}]},
        {"id": "settings", "source": "settings", "segments": [{"in": 9.5, "out": 18.5}, {"in": 24, "out": 39}], "speed": 1.5,
         "caption": {"text": t['s_app_c']}, "speech": {"text": t['s_app_s']},
         "zooms": [{"start": 1.5, "end": 4.2, "hold": False, "keys": [{"t": 1.5, "rect": MON_ROW}]},
                   {"start": 7.0, "end": 10.5, "hold": False, "keys": [{"t": 7.0, "rect": APPEARANCE}]}]},
        {"id": "outro", "source": "outro", "segments": seg(0, t['s_outro_len']), "layout": {"margin": FULL, "shadow": False}, "fadeOut": 1.0,
         "speech": {"text": t['s_outro_s']}},
    ]
    return p


for lang in ("en", "ja"):
    for kind, fn in (("long", long_project), ("short", short_project)):
        path = os.path.join(WORK, f"dayglassbar-{kind}-{lang}.stepcut.json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(fn(lang), f, ensure_ascii=False, indent=2)
        print(path)
