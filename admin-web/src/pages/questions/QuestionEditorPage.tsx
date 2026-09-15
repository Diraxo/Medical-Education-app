import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import type { AnswerChoice } from '../../lib/types';
import { fetchExamCategoryOptions, type Option } from '../../lib/options';
import { PageHeader } from '../../components/Layout';
import { Banner, ConfirmDialog, ErrorBlock, LoadingBlock } from '../../components/ui';

type Difficulty = 'easy' | 'medium' | 'hard';
type QuestionType = 'mcq' | 'maq' | 'truefalse';

interface DraftChoice {
  id?: string;
  text: string;
  isCorrect: boolean;
}

export function QuestionEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const navigate = useNavigate();

  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState<string | null>(null);

  const [prompt, setPrompt] = useState('');
  const [explanation, setExplanation] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [difficulty, setDifficulty] = useState<Difficulty | ''>('medium');
  const [questionType, setQuestionType] = useState<QuestionType>('mcq');
  const [tags, setTags] = useState('');
  const [source, setSource] = useState('');
  const [subjects, setSubjects] = useState<Option[]>([]);
  const [chapters, setChapters] = useState<Option[]>([]);
  const [topics, setTopics] = useState<Option[]>([]);
  const [subjectId, setSubjectId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [examCategories, setExamCategories] = useState<Option[]>([]);
  const [selectedExamCategoryIds, setSelectedExamCategoryIds] = useState<string[]>([]);
  const [choices, setChoices] = useState<DraftChoice[]>([
    { text: '', isCorrect: true },
    { text: '', isCorrect: false },
  ]);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('subjects').select('id, name').order('name').then(({ data }) => setSubjects((data ?? []).map((s) => ({ id: s.id, label: s.name }))));
    fetchExamCategoryOptions().then(setExamCategories);
  }, []);

  useEffect(() => {
    if (!subjectId) {
      setChapters([]);
      return;
    }
    supabase
      .from('chapters')
      .select('id, title')
      .eq('subject_id', subjectId)
      .order('sort_order')
      .then(({ data }) => setChapters((data ?? []).map((c) => ({ id: c.id, label: c.title }))));
  }, [subjectId]);

  useEffect(() => {
    if (!chapterId) {
      setTopics([]);
      return;
    }
    supabase
      .from('topics')
      .select('id, title')
      .eq('chapter_id', chapterId)
      .order('sort_order')
      .then(({ data }) => setTopics((data ?? []).map((t) => ({ id: t.id, label: t.title }))));
  }, [chapterId]);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    async function load() {
      const [{ data, error: err }, { data: choiceRows }, { data: links }] = await Promise.all([
        supabase.from('questions').select('*').eq('id', id!).single(),
        supabase.from('answer_choices').select('*').eq('question_id', id!).order('sort_order'),
        supabase.from('question_exam_categories').select('exam_category_id').eq('question_id', id!),
      ]);
      if (cancelled) return;
      if (err) {
        setError(err.message);
        setLoading(false);
        return;
      }
      setPrompt(data.prompt);
      setExplanation(data.explanation);
      setImageUrl(data.image_url ?? '');
      setDifficulty(data.difficulty ?? '');
      setQuestionType(data.question_type ?? 'mcq');
      setTags((data.tags ?? []).join(', '));
      setSource(data.source ?? '');
      setSubjectId(data.subject_id ?? '');
      setChapterId(data.chapter_id ?? '');
      setTopicId(data.topic_id ?? '');
      setSelectedExamCategoryIds((links ?? []).map((l) => l.exam_category_id));
      if (choiceRows && choiceRows.length > 0) {
        setChoices((choiceRows as AnswerChoice[]).map((c) => ({ id: c.id, text: c.text, isCorrect: c.is_correct })));
      }
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  function updateChoice(index: number, patch: Partial<DraftChoice>) {
    setChoices((prev) => prev.map((c, i) => (i === index ? { ...c, ...patch } : c)));
  }

  function toggleCorrect(index: number) {
    setChoices((prev) =>
      prev.map((c, i) => {
        if (questionType === 'maq') return i === index ? { ...c, isCorrect: !c.isCorrect } : c;
        return { ...c, isCorrect: i === index };
      }),
    );
  }

  function addChoice() {
    setChoices((prev) => [...prev, { text: '', isCorrect: false }]);
  }

  function removeChoice(index: number) {
    setChoices((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSave() {
    const trimmedChoices = choices.map((c) => ({ ...c, text: c.text.trim() })).filter((c) => c.text.length > 0);
    if (!prompt.trim()) {
      setSaveError('Question prompt is required.');
      return;
    }
    if (trimmedChoices.length < 2) {
      setSaveError('At least two answer choices are required.');
      return;
    }
    if (!trimmedChoices.some((c) => c.isCorrect)) {
      setSaveError('Mark at least one choice as correct.');
      return;
    }
    setSaving(true);
    setSaveError(null);

    const payload = {
      prompt: prompt.trim(),
      explanation: explanation.trim(),
      image_url: imageUrl.trim() || null,
      difficulty: difficulty || null,
      question_type: questionType,
      tags: tags.split(',').map((s) => s.trim()).filter(Boolean),
      source: source.trim() || null,
      subject_id: subjectId || null,
      chapter_id: chapterId || null,
      topic_id: topicId || null,
    };

    let questionId = id;
    if (isNew) {
      const { data, error: err } = await supabase.from('questions').insert(payload).select('id').single();
      if (err) {
        setSaving(false);
        setSaveError(err.message);
        return;
      }
      questionId = data.id;
    } else {
      const { error: err } = await supabase.from('questions').update(payload).eq('id', id!);
      if (err) {
        setSaving(false);
        setSaveError(err.message);
        return;
      }
      // Replace choices wholesale — simplest correct approach for a small
      // per-question choice set; the correct-answer sync trigger recomputes
      // questions.correct_answer_id from whatever rows end up in place.
      await supabase.from('answer_choices').delete().eq('question_id', questionId!);
    }

    const { error: choicesErr } = await supabase.from('answer_choices').insert(
      trimmedChoices.map((c, i) => ({
        question_id: questionId!,
        text: c.text,
        is_correct: c.isCorrect,
        sort_order: i,
      })),
    );
    if (choicesErr) {
      setSaving(false);
      setSaveError(choicesErr.message);
      return;
    }

    await supabase.from('question_exam_categories').delete().eq('question_id', questionId!);
    if (selectedExamCategoryIds.length > 0) {
      await supabase
        .from('question_exam_categories')
        .insert(selectedExamCategoryIds.map((examCategoryId) => ({ question_id: questionId!, exam_category_id: examCategoryId })));
    }

    setSaving(false);
    if (isNew) navigate(`/questions/${questionId}`, { replace: true });
  }

  async function handleDelete() {
    if (!id) return;
    setSaving(true);
    const { error: err } = await supabase.from('questions').delete().eq('id', id);
    setSaving(false);
    if (err) {
      setDeleteError(
        err.message.includes('violates foreign key')
          ? 'This question is used in a test/QOTD/custom module. Remove those references first.'
          : err.message,
      );
      return;
    }
    navigate('/questions');
  }

  if (loading) return <LoadingBlock />;
  if (error) return <ErrorBlock message={error} />;

  return (
    <div className="page">
      <PageHeader
        title={isNew ? 'New question' : 'Edit question'}
        actions={
          !isNew ? (
            <button className="btn btn-danger" onClick={() => setDeleting(true)}>
              Delete
            </button>
          ) : undefined
        }
      />
      <div className="card card-pad" style={{ maxWidth: 800 }}>
        {saveError && <Banner kind="error">{saveError}</Banner>}
        <div className="field">
          <label>Prompt</label>
          <textarea rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
        </div>
        <div className="field">
          <label>Explanation</label>
          <textarea rows={3} value={explanation} onChange={(e) => setExplanation(e.target.value)} />
        </div>
        <div className="field">
          <label>Image URL (optional)</label>
          <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
        </div>

        <div className="section-title">Answer choices</div>
        <div className="field-hint" style={{ marginBottom: 10 }}>
          {questionType === 'maq' ? 'Check every correct choice.' : 'Select the single correct choice.'}
        </div>
        {choices.map((c, i) => (
          <div key={c.id ?? i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <input
              type={questionType === 'maq' ? 'checkbox' : 'radio'}
              name="correct-choice"
              checked={c.isCorrect}
              onChange={() => toggleCorrect(i)}
              style={{ width: 'auto', flexShrink: 0 }}
            />
            <input value={c.text} onChange={(e) => updateChoice(i, { text: e.target.value })} placeholder={`Choice ${i + 1}`} />
            <button className="btn btn-ghost btn-sm" onClick={() => removeChoice(i)} disabled={choices.length <= 2}>
              ✕
            </button>
          </div>
        ))}
        <button className="btn btn-secondary btn-sm" onClick={addChoice} style={{ marginBottom: 20 }}>
          Add choice
        </button>

        <div className="field-row">
          <div className="field">
            <label>Difficulty</label>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
              <option value="">Unset</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <div className="field">
            <label>Question type</label>
            <select value={questionType} onChange={(e) => setQuestionType(e.target.value as QuestionType)}>
              <option value="mcq">Single correct (MCQ)</option>
              <option value="maq">Multiple correct (MAQ)</option>
              <option value="truefalse">True / False</option>
            </select>
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label>Subject</label>
            <select
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setChapterId('');
                setTopicId('');
              }}
            >
              <option value="">None (standalone QBank question)</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Chapter</label>
            <select
              value={chapterId}
              onChange={(e) => {
                setChapterId(e.target.value);
                setTopicId('');
              }}
              disabled={!subjectId}
            >
              <option value="">None</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="field">
          <label>Topic</label>
          <select value={topicId} onChange={(e) => setTopicId(e.target.value)} disabled={!chapterId}>
            <option value="">None</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>Exam categories</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {examCategories.map((ec) => (
              <label key={ec.id} className="checkbox-row" style={{ fontWeight: 400 }}>
                <input
                  type="checkbox"
                  checked={selectedExamCategoryIds.includes(ec.id)}
                  onChange={(e) =>
                    setSelectedExamCategoryIds((prev) =>
                      e.target.checked ? [...prev, ec.id] : prev.filter((x) => x !== ec.id),
                    )
                  }
                />
                {ec.label}
              </label>
            ))}
            {examCategories.length === 0 && <span className="text-muted">No exam categories yet.</span>}
          </div>
        </div>

        <div className="field-row">
          <div className="field">
            <label>Tags (comma-separated)</label>
            <input value={tags} onChange={(e) => setTags(e.target.value)} />
          </div>
          <div className="field">
            <label>Source</label>
            <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="NEET PG 2022" />
          </div>
        </div>

        <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : isNew ? 'Create question' : 'Save changes'}
        </button>
      </div>

      {deleting && (
        <ConfirmDialog
          title="Delete question"
          message={
            <>
              {deleteError && <Banner kind="error">{deleteError}</Banner>}
              Delete this question? This cannot be undone.
            </>
          }
          confirmLabel="Delete"
          danger
          busy={saving}
          onConfirm={handleDelete}
          onCancel={() => {
            setDeleting(false);
            setDeleteError(null);
          }}
        />
      )}
    </div>
  );
}
