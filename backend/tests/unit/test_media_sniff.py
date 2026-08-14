"""Media MIME aniqlash — ID3 tegli mp3, imzolar va konteyner aniqlashtirish."""

from app.modules.media.service import _refine_container_mime, _signature_mime, _sniff_mime

# Brauzer MediaRecorder'i yozadigan WebM/Opus faylning boshi (EBML + Tracks)
_WEBM_HEAD = (
    b"\x1aE\xdf\xa3\x9f"
    b"\x42\x86\x81\x01\x42\xf7\x81\x01\x42\xf2\x81\x04\x42\xf3\x81\x08"
    b"\x42\x82\x84webm\x42\x87\x81\x02\x42\x85\x81\x02"
)


def test_id3_tagged_mp3_detected_as_audio():
    # Katta ID3 tegi tufayli libmagic 'octet-stream' desa ham imzo bo'yicha aniqlanadi
    head = b"ID3\x03\x00\x00\x00\x00#v" + b"\x00" * 100
    assert _signature_mime(head) == "audio/mpeg"


def test_raw_mpeg_frame_sync_detected():
    assert _signature_mime(b"\xff\xfb\x90\x00" + b"\x00" * 50) == "audio/mpeg"


def test_wav_and_ogg_signatures():
    assert _signature_mime(b"RIFF\x00\x00\x00\x00WAVEfmt ") == "audio/wav"
    assert _signature_mime(b"OggS\x00\x02\x00\x00") == "audio/ogg"


def test_unknown_signature_returns_none():
    assert _signature_mime(b"hello world, not a media file") is None


def test_sniff_keeps_libmagic_result_when_specific():
    # PNG imzosi — libmagic aniq javob beradi, fallback ishlatilmaydi
    png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
    assert _sniff_mime(png, "application/octet-stream") == "image/png"


def test_sniff_falls_back_to_declared_when_nothing_matches():
    assert _sniff_mime(b"\x00\x01\x02\x03", "audio/mpeg") == "audio/mpeg"


# ── Konteyner aniqlashtirish (speaking javoblari uchun hal qiluvchi) ──


def test_audio_only_webm_becomes_audio():
    # libmagic audio-only WebM'ni ham 'video/webm' deydi — kodek bo'yicha tuzatiladi
    head = _WEBM_HEAD + b"\x16T\xaek\x86\x86A_OPUS" + b"\x00" * 500
    assert _refine_container_mime(head, "video/webm") == "audio/webm"
    assert _sniff_mime(head, "audio/webm;codecs=opus") == "audio/webm"


def test_webm_with_video_track_stays_video():
    head = _WEBM_HEAD + b"\x16T\xaek\x86\x85V_VP9\x86\x86A_OPUS" + b"\x00" * 500
    assert _refine_container_mime(head, "video/webm") == "video/webm"


def test_webm_without_known_codec_keeps_detected_type():
    assert _refine_container_mime(_WEBM_HEAD, "video/webm") == "video/webm"


def test_ogg_opus_recognised_as_audio():
    # Firefox MediaRecorder — Ogg/Opus; libmagic 'application/ogg' deyishi mumkin
    head = b"OggS\x00\x02" + b"\x00" * 20 + b"OpusHead\x01\x02"
    assert _refine_container_mime(head, "application/ogg") == "audio/ogg"


def test_declared_type_parameters_are_stripped():
    # Brauzer "audio/webm;codecs=opus" deb yuboradi — parametr ruxsat ro'yxatiga tushmaydi
    assert _sniff_mime(b"\x00\x01\x02\x03", "audio/webm;codecs=opus") == "audio/webm"
    assert _sniff_mime(b"\x00\x01\x02\x03", "AUDIO/MPEG ") == "audio/mpeg"


def test_mp4_handler_type_decides_audio_or_video():
    # Safari MediaRecorder — audio/mp4 (moov ichida faqat 'soun' handleri)
    audio = b"\x00\x00\x00\x18ftypmp42" + b"\x00" * 40 + b"hdlrsoun" + b"\x00" * 60
    both = audio + b"hdlrvide" + b"\x00" * 60
    assert _refine_container_mime(audio, "video/mp4") == "audio/mp4"
    assert _refine_container_mime(both, "video/mp4") == "video/mp4"
