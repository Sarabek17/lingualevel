/** Dars ichidagi o'yin bo'limi — payload'ni o'qib mos o'yinni ishga tushiradi. */
import type { Section } from '@/shared/api/types';
import { GAME_META, parseGamePayload } from '../model/types';
import { GameShell, type GameChildProps } from './GameShell';
import { WordMatch } from './WordMatch';
import { FlipMemory } from './FlipMemory';
import { WordScramble } from './WordScramble';
import { SentenceBuilder } from './SentenceBuilder';
import { QuizRush } from './QuizRush';
import { Hangman } from './Hangman';
import { Crossword } from './Crossword';

export function GameSection({ section }: { section: Section }) {
  const payload = parseGamePayload(section.payload);
  if (!payload) {
    return (
      <div className="card muted text-center">
        🎮 O'yin sozlanmagan yoki manba yetarli emas (kamida 3 juft/2 gap kerak).
      </div>
    );
  }

  const meta = GAME_META[payload.game_type];
  const pairs = payload.data.pairs ?? [];
  const sentences = payload.data.sentences ?? [];
  const itemCount = meta.source === 'pairs' ? pairs.length : sentences.length;

  const renderGame = (props: GameChildProps) => {
    switch (payload.game_type) {
      case 'word_match':
        return <WordMatch pairs={pairs} {...props} />;
      case 'flip_memory':
        return <FlipMemory pairs={pairs} {...props} />;
      case 'word_scramble':
        return <WordScramble pairs={pairs} {...props} />;
      case 'sentence_builder':
        return <SentenceBuilder sentences={sentences} {...props} />;
      case 'quiz_rush':
        return (
          <QuizRush
            pairs={pairs}
            secondsPerQuestion={payload.config?.seconds_per_question ?? 10}
            {...props}
          />
        );
      case 'hangman':
        return <Hangman pairs={pairs} {...props} />;
      case 'crossword':
        return <Crossword pairs={pairs} {...props} />;
    }
  };

  return (
    <GameShell sectionId={section.id} meta={meta} itemCount={itemCount}>
      {renderGame}
    </GameShell>
  );
}
