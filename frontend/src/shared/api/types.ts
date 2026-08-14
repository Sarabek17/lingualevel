/**
 * Backend API tiplari — qo'lda yozilgan (backend Pydantic sxemalariga mos).
 * Barcha modul javoblari shu yerda markazlashgan.
 */

// ─────────────── Enumlar ───────────────
export type UserRole = 'admin' | 'teacher' | 'student';
export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type SkillType =
  | 'listening'
  | 'reading'
  | 'writing'
  | 'speaking'
  | 'grammar'
  | 'vocabulary'
  | 'mixed';
export type SectionType =
  | 'text'
  | 'audio'
  | 'video'
  | 'pdf'
  | 'image'
  | 'writing'
  | 'speaking'
  | 'game';
export type PublishStatus = 'draft' | 'published';
export type LessonState = 'locked' | 'unlocked' | 'completed';
export type MediaKind = 'audio' | 'video' | 'pdf' | 'image';
export type QuestionType =
  | 'mcq_single'
  | 'mcq_multi'
  | 'true_false'
  | 'gap_fill'
  | 'matching'
  | 'ordering'
  | 'writing'
  | 'speaking';
export type TestKind = 'lesson_exercise' | 'checkpoint' | 'placement' | 'final';
export type AttemptStatus = 'in_progress' | 'submitted' | 'pending_review' | 'graded';
export type SubmissionStatus =
  | 'pending'
  | 'processing'
  | 'needs_review'
  | 'approved'
  | 'failed';

export type UUID = string;

// ─────────────── Xatolik konverti ───────────────
export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}
export interface ApiErrorEnvelope {
  error: ApiError;
}

// ─────────────── Pagination ───────────────
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

// ─────────────── Notifications ───────────────
export type NotificationType =
  | 'reminder'
  | 'streak'
  | 'badge'
  | 'unlock'
  | 'review'
  | 'course'
  | 'system';

export interface AppNotification {
  id: UUID;
  type: NotificationType;
  title: string;
  body: string;
  icon: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

// ─────────────── Auth / Users ───────────────
export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface User {
  id: UUID;
  username: string;
  full_name: string;
  role: UserRole;
  level: CEFRLevel;
  is_active: boolean;
  xp_total: number;
  streak_days: number;
  daily_xp_goal: number;
  last_active_date: string | null;
  created_at: string;
}

export interface UserCreate {
  username: string;
  full_name: string;
  password: string;
  role: UserRole;
  level: CEFRLevel;
  daily_xp_goal: number;
}

export interface UserUpdate {
  full_name?: string;
  role?: UserRole;
  level?: CEFRLevel;
  is_active?: boolean;
  daily_xp_goal?: number;
}

// ─────────────── Content ───────────────
export interface Course {
  id: UUID;
  title: string;
  description: string;
  level: CEFRLevel;
  order_index: number;
  status: PublishStatus;
  created_at: string;
}

export interface Module {
  id: UUID;
  course_id: UUID;
  title: string;
  description: string;
  order_index: number;
  status: PublishStatus;
}

export interface Lesson {
  id: UUID;
  module_id: UUID;
  title: string;
  skill: SkillType;
  order_index: number;
  is_checkpoint: boolean;
  pass_threshold: number;
  xp_reward: number;
  status: PublishStatus;
}

export interface Section {
  id: UUID;
  type: SectionType;
  order_index: number;
  body: string;
  media_id: UUID | null;
  transcript: string | null;
  /** Game bo'lim manbasi: {game_type, data, config} */
  payload?: Record<string, unknown> | null;
}

export interface LessonDetail extends Lesson {
  sections: Section[];
  /** Darsga biriktirilgan mashq testining ID'si (GET /learn/lessons/{id}). */
  test_id?: UUID | null;
}

export interface SectionIn {
  type: SectionType;
  order_index: number;
  body: string;
  media_id?: UUID | null;
  transcript?: string | null;
  payload?: Record<string, unknown> | null;
}

export interface CourseIn {
  title: string;
  description: string;
  level: CEFRLevel;
  order_index: number;
}
export interface ModuleIn {
  title: string;
  description: string;
  order_index: number;
}
export interface LessonIn {
  title: string;
  skill: SkillType;
  order_index: number;
  is_checkpoint: boolean;
  pass_threshold: number;
  xp_reward: number;
}
export interface ReorderItem {
  id: UUID;
  order_index: number;
}

// ─────────────── Media ───────────────
export interface Media {
  id: UUID;
  kind: MediaKind;
  original_name: string;
  content_type: string;
  size_bytes: number;
  created_at: string;
}

// ─────────────── Learning path ───────────────
export interface PathNode {
  lesson_id: UUID;
  title: string;
  skill: SkillType;
  is_checkpoint: boolean;
  state: LessonState;
  stars: number;
  best_score: number;
}
export interface PathModule {
  module_id: UUID;
  title: string;
  order_index: number;
  lessons: PathNode[];
}
export interface LearningPath {
  course_id: UUID;
  course_title: string;
  modules: PathModule[];
  completed_count: number;
  total_count: number;
}

export interface Badge {
  code: string;
  title: string;
  description: string;
  icon: string;
}

export interface Progression {
  lesson_completed?: boolean;
  stars?: number;
  xp_gained?: number;
  xp_total?: number;
  streak_days?: number;
  unlocked_lesson_id?: UUID | null;
  new_badges?: Badge[];
  /** Daraja imtihoni yakuni (faqat `final` test topshirilganda keladi) */
  level_exam?: LevelExamResult;
  /** Darajalash testi: nechta dars avtomatik ochildi */
  placement_unlocked_lessons?: number;
}

export interface LeaderboardEntry {
  user_id: UUID;
  full_name: string;
  xp_total: number;
  streak_days: number;
  rank: number;
}

export interface GamificationSummary {
  xp_total: number;
  streak_days: number;
  daily_xp_goal: number;
  xp_today: number;
  goal_reached_today: boolean;
  badges: Badge[];
}

// ─────────────── Testing ───────────────
export interface McqOption {
  id: string;
  text: string;
}
export interface McqPayload {
  options: McqOption[];
}
export interface GapFillBlank {
  id: string;
}
export interface GapFillPayload {
  text_template: string;
  blanks: GapFillBlank[];
}
export interface MatchingPayload {
  lefts: string[];
  rights: string[];
}
export interface OrderingItem {
  id: string;
  text: string;
}
export interface OrderingPayload {
  items: OrderingItem[];
}

export interface QuestionPublic {
  id: UUID;
  type: QuestionType;
  prompt: string;
  media_id: UUID | null;
  payload: Record<string, unknown>;
  points: number;
}

// Javob formatlari (turi bo'yicha)
export type McqResponse = { selected_option_ids: string[] };
export type TrueFalseResponse = { answer: boolean };
export type GapFillResponse = { answers: Record<string, string> };
export type MatchingResponse = { matches: Record<string, string> };
export type OrderingResponse = { order: string[] };
export type QuestionResponse =
  | McqResponse
  | TrueFalseResponse
  | GapFillResponse
  | MatchingResponse
  | OrderingResponse
  | Record<string, unknown>;

export interface AttemptStart {
  attempt_id: UUID;
  test_id: UUID;
  title: string;
  time_limit_seconds: number | null;
  questions: QuestionPublic[];
}

export interface AnswerSubmit {
  question_id: UUID;
  response: QuestionResponse;
}

export interface AnswerResult {
  question_id: UUID;
  is_correct: boolean | null;
  points_awarded: number;
  max_points: number;
  explanation: string | null;
}

export interface AttemptResult {
  attempt_id: UUID;
  status: AttemptStatus;
  score_percent: number;
  passed: boolean;
  stars: number;
  results: AnswerResult[];
  progression: Progression | null;
}

// ─────────────── Daraja imtihoni ───────────────
export type ExamState =
  | 'none'
  | 'locked'
  | 'not_ready'
  | 'lessons_incomplete'
  | 'available'
  | 'attempts_exhausted'
  | 'passed';

export type LevelStateKind = 'locked' | 'in_progress' | 'exam_available' | 'passed';

/** Imtihon topshirilgach `AttemptResult.progression.level_exam` ichida keladi. */
export interface LevelExamResult {
  level: CEFRLevel;
  passed: boolean;
  score_percent: number;
  correct_count: number;
  question_count: number;
  first_pass: boolean;
  unlocked_level: CEFRLevel | null;
  xp_gained: number;
  xp_total: number;
  streak_days: number;
  pass_threshold: number;
  correct_needed: number;
}

export interface StudentExamInfo {
  test_id: UUID;
  title: string;
  state: ExamState;
  draw_count: number;
  pass_threshold: number;
  correct_needed: number;
  time_limit_seconds: number | null;
  max_attempts: number | null;
  attempts_used: number;
  best_score: number;
  passed: boolean;
}

export interface StudentLevel {
  level: CEFRLevel;
  state: LevelStateKind;
  accessible: boolean;
  course_ids: UUID[];
  lessons_total: number;
  lessons_completed: number;
  exam: StudentExamInfo | null;
  blocked_by_level: CEFRLevel | null;
}

// ── O'qituvchi paneli ──
export interface ExamConfig {
  test_id: UUID;
  level: CEFRLevel;
  title: string;
  pass_threshold: number;
  draw_count: number;
  time_limit_seconds: number | null;
  max_attempts: number | null;
  shuffle_questions: boolean;
  bank_size: number;
  bank_ready: boolean;
  audio_questions: number;
  type_counts: Record<string, number>;
  correct_needed: number;
}

export interface ExamConfigIn {
  title?: string | null;
  pass_threshold: number;
  draw_count: number;
  time_limit_seconds?: number | null;
  max_attempts?: number | null;
  shuffle_questions: boolean;
}

export interface AdminLevelRow {
  level: CEFRLevel;
  course_count: number;
  lesson_count: number;
  exam: ExamConfig | null;
  students_attempted: number;
  students_passed: number;
}

export interface BankQuestion {
  id: UUID;
  type: QuestionType;
  prompt: string;
  media_id: UUID | null;
  payload: Record<string, unknown>;
  points: number;
  explanation: string | null;
  topic_tag: string | null;
}

export interface BankPage {
  items: BankQuestion[];
  total: number;
  page: number;
  size: number;
}

export interface BulkQuestionsResult {
  created: number;
  bank_size: number;
  bank_ready: boolean;
  skipped: string[];
}

export interface ExamStudentResult {
  user_id: UUID;
  full_name: string;
  username: string;
  attempts: number;
  best_score: number;
  correct_best: number;
  passed: boolean;
  last_attempt_at: string;
}

export interface ExamAttemptRow {
  attempt_id: UUID;
  user_id: UUID;
  full_name: string;
  username: string;
  score_percent: number;
  correct_count: number;
  question_count: number;
  passed: boolean;
  status: string;
  created_at: string;
}

export interface ExamAttemptPage {
  items: ExamAttemptRow[];
  total: number;
  page: number;
  size: number;
}

export interface AttemptAnswerDetail {
  question_id: UUID;
  type: QuestionType;
  prompt: string;
  media_id: UUID | null;
  topic_tag: string | null;
  response: Record<string, unknown>;
  correct_payload: Record<string, unknown>;
  is_correct: boolean | null;
  points_awarded: number;
  max_points: number;
}

export interface ExamAttemptDetail {
  attempt_id: UUID;
  level: CEFRLevel | null;
  title: string;
  user_id: UUID;
  full_name: string;
  username: string;
  score_percent: number;
  passed: boolean;
  pass_threshold: number;
  correct_count: number;
  question_count: number;
  created_at: string;
  answers: AttemptAnswerDetail[];
}

// Admin savol qurish
export interface QuestionCreate {
  type: QuestionType;
  prompt: string;
  media_id?: UUID | null;
  payload: Record<string, unknown>;
  points: number;
  explanation?: string | null;
  topic_tag?: string | null;
}
export interface QuestionAdmin extends QuestionCreate {
  id: UUID;
}
export interface TestCreate {
  title: string;
  kind: TestKind;
  lesson_id?: UUID | null;
  pass_threshold: number;
  time_limit_seconds?: number | null;
  max_attempts?: number | null;
  shuffle_questions: boolean;
  draw_count?: number | null;
}
export interface Test {
  id: UUID;
  title: string;
  kind: TestKind;
  lesson_id: UUID | null;
  pass_threshold: number;
  time_limit_seconds: number | null;
  max_attempts: number | null;
  shuffle_questions: boolean;
  draw_count: number | null;
}

// ─────────────── Writing (AI baholash) ───────────────
export interface GrammarIssue {
  offset: number;
  length: number;
  message: string;
  replacements: string[];
  rule_id: string | null;
  category: string | null;
}
export interface RubricScore {
  criterion: string;
  score: number;
  max_score: number;
  comment: string;
}
export interface WritingFeedback {
  overall_score: number;
  rubric: RubricScore[];
  grammar_issues: GrammarIssue[];
  summary: string;
  strengths: string[];
  improvements: string[];
}
export interface WritingSubmission {
  id: UUID;
  user_id: UUID;
  lesson_id: UUID | null;
  prompt_text: string;
  text: string;
  word_count: number;
  status: SubmissionStatus;
  ai_feedback: WritingFeedback | null;
  ai_score: number | null;
  teacher_score: number | null;
  final_score: number | null;
  teacher_comment: string | null;
  created_at: string;
}

// ─────────────── Speaking (AI baholash) ───────────────
export interface SpeakingReport {
  transcript: string;
  duration_seconds: number;
  words_per_minute: number;
  accuracy_percent: number | null;
  mispronounced_words: string[];
  fluency_score: number;
  overall_score: number;
  summary: string;
}
export interface SpeakingSubmission {
  id: UUID;
  user_id: UUID;
  lesson_id: UUID | null;
  prompt_text: string;
  reference_text: string | null;
  audio_media_id: UUID;
  status: SubmissionStatus;
  transcript: string | null;
  ai_report: SpeakingReport | null;
  ai_score: number | null;
  teacher_score: number | null;
  final_score: number | null;
  teacher_comment: string | null;
  created_at: string;
}

// ─────────────── Vocab ───────────────
export interface VocabSet {
  id: UUID;
  title: string;
  description: string;
}
export interface VocabWord {
  id: UUID;
  set_id: UUID;
  term: string;
  translation: string;
  transcription: string | null;
  example: string | null;
  audio_media_id: UUID | null;
  image_media_id: UUID | null;
}
export interface ReviewCard {
  word_id: UUID;
  term: string;
  translation: string;
  transcription: string | null;
  example: string | null;
  audio_media_id: UUID | null;
}
export interface ReviewResult {
  word_id: UUID;
  next_due: string;
  interval_days: number;
}
export interface VocabStats {
  total_words: number;
  learned: number;
  due_today: number;
}

// ─────────────── Analytics ───────────────
export interface SkillScore {
  skill: SkillType;
  avg_score: number;
  attempts: number;
}
export interface RecentActivity {
  lesson_id: UUID | null;
  activity_type: string;
  score_percent: number;
  passed: boolean;
  occurred_at: string;
}
export interface StudentDashboard {
  xp_total: number;
  streak_days: number;
  completed_lessons: number;
  skill_scores: SkillScore[];
  recent: RecentActivity[];
}
export interface AdminStudentRow {
  user_id: UUID;
  full_name: string;
  username: string;
  level: string;
  xp_total: number;
  streak_days: number;
  completed_lessons: number;
  last_active_date: string | null;
}
export interface StuckStudent {
  user_id: UUID;
  full_name: string;
  lesson_id: UUID;
  lesson_title: string;
  attempts_count: number;
  best_score: number;
}
export interface WeakTopic {
  topic_tag: string;
  total_answers: number;
  correct_ratio: number;
}
