import { useState } from 'react';
import { Button, Card, toast } from '@/shared/ui';
import { SmartMedia } from '@/shared/media';
import { isApiError } from '@/shared/api/client';
import { errorMessage, t } from '@/app/i18n';
import type { LessonDetail, Section, SectionType, UUID } from '@/shared/api/types';
import { useAddSection, useDeleteSection } from '../api/contentApi';

const SECTION_TYPES: SectionType[] = ['text', 'audio', 'video', 'pdf', 'image', 'writing', 'speaking'];
const NEEDS_MEDIA: SectionType[] = ['audio', 'video', 'pdf', 'image'];

const SECTION_LABELS: Record<SectionType, string> = {
  text: '📄 Matn',
  audio: '🎧 Audio (listening)',
  video: '🎬 Video',
  pdf: '📕 PDF',
  image: '🖼️ Rasm',
  writing: '✍️ Insho topshirig‘i (writing)',
  speaking: '🎙️ Gapirish topshirig‘i (speaking)',
};

export function SectionEditor({ lesson }: { lesson: LessonDetail }) {
  const add = useAddSection();
  const del = useDeleteSection();

  const [type, setType] = useState<SectionType>('text');
  const [body, setBody] = useState('');
  const [mediaId, setMediaId] = useState('');
  const [transcript, setTranscript] = useState('');

  const sections = [...lesson.sections].sort((a, b) => a.order_index - b.order_index);

  const submit = async () => {
    if (NEEDS_MEDIA.includes(type) && !mediaId.trim()) {
      toast.error('Media ID kiriting (Media sahifasidan nusxalang)');
      return;
    }
    try {
      await add.mutateAsync({
        lessonId: lesson.id,
        payload: {
          type,
          order_index: sections.length,
          body: body.trim(),
          media_id: NEEDS_MEDIA.includes(type) ? (mediaId.trim() as UUID) : null,
          transcript: type === 'audio' || type === 'speaking' ? transcript.trim() || null : null,
        },
      });
      toast.success('Bo‘lim qo‘shildi');
      setBody('');
      setMediaId('');
      setTranscript('');
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };

  const remove = async (s: Section) => {
    if (!window.confirm('Bo‘limni o‘chirasizmi?')) return;
    try {
      await del.mutateAsync({ id: s.id, lessonId: lesson.id });
      toast.success('O‘chirildi');
    } catch (e) {
      toast.error(isApiError(e) ? errorMessage(e.code, e.message) : t('common.error'));
    }
  };

  return (
    <div className="stack">
      <h3>📄 Bo‘limlar (sections)</h3>

      {sections.length === 0 ? (
        <p className="muted small">Hali bo‘lim yo‘q.</p>
      ) : (
        <div className="stack-sm">
          {sections.map((s) => (
            <Card key={s.id} tight>
              <div className="row-between">
                <span className="pill pill-blue">{SECTION_LABELS[s.type]}</span>
                <button className="btn btn-ghost btn-sm" onClick={() => remove(s)}>
                  🗑️
                </button>
              </div>
              {(s.type === 'text' || s.type === 'writing' || s.type === 'speaking') && s.body && (
                <p className="small" style={{ marginTop: 8 }}>{s.body.slice(0, 200)}</p>
              )}
              {s.media_id && (
                <div style={{ marginTop: 8 }}>
                  <SmartMedia mediaId={s.media_id} />
                </div>
              )}
              {s.transcript && <p className="faint small" style={{ marginTop: 6 }}>Transkript: {s.transcript.slice(0, 120)}</p>}
            </Card>
          ))}
        </div>
      )}

      <Card>
        <div className="stack-sm">
          <div className="strong">+ Yangi bo‘lim</div>
          <div className="field">
            <label>Turi</label>
            <select className="select" value={type} onChange={(e) => setType(e.target.value as SectionType)}>
              {SECTION_TYPES.map((tp) => (
                <option key={tp} value={tp}>
                  {SECTION_LABELS[tp]}
                </option>
              ))}
            </select>
          </div>

          {NEEDS_MEDIA.includes(type) ? (
            <>
              <div className="field">
                <label>Media ID (Media sahifasidan nusxalang)</label>
                <input className="input mono" value={mediaId} onChange={(e) => setMediaId(e.target.value)} placeholder="media UUID" />
              </div>
              {type === 'image' && (
                <div className="field">
                  <label>Izoh / sarlavha (ixtiyoriy)</label>
                  <input className="input" value={body} onChange={(e) => setBody(e.target.value)} />
                </div>
              )}
              {type === 'audio' && (
                <div className="field">
                  <label>Transkript (javobdan keyin ochiladi — listening uchun)</label>
                  <textarea className="textarea" style={{ minHeight: 60 }} value={transcript} onChange={(e) => setTranscript(e.target.value)} />
                </div>
              )}
            </>
          ) : type === 'text' ? (
            <div className="field">
              <label>Matn (markdown qo‘llab-quvvatlanadi)</label>
              <textarea className="textarea" value={body} onChange={(e) => setBody(e.target.value)} />
            </div>
          ) : (
            /* writing yoki speaking — o'qituvchi topshiriq matnini (prompt) yozadi */
            <>
              <div className="field">
                <label>
                  {type === 'writing' ? 'Insho topshirig‘i (prompt)' : 'Gapirish topshirig‘i (prompt)'}
                </label>
                <textarea
                  className="textarea"
                  style={{ minHeight: 80 }}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={
                    type === 'writing'
                      ? 'Masalan: Rejangiz kutilmaganda o‘zgargan holatni tasvirlang. Kamida 2 ta Past Perfect ishlating. (60–100 so‘z)'
                      : 'Masalan: O‘zingizni va rolingizni 45 soniyada tanishtiring.'
                  }
                />
              </div>
              {type === 'speaking' && (
                <div className="field">
                  <label>Namuna matn / reference (ixtiyoriy — o‘qib berish uchun)</label>
                  <textarea
                    className="textarea"
                    style={{ minHeight: 60 }}
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                  />
                </div>
              )}
            </>
          )}

          <Button onClick={submit} loading={add.isPending}>
            {t('common.add')}
          </Button>
        </div>
      </Card>
    </div>
  );
}
