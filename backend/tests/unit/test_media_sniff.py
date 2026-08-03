"""Media MIME aniqlash — ID3 tegli mp3 va boshqa imzolar."""

from app.modules.media.service import _signature_mime, _sniff_mime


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
