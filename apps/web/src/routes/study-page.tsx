import { useStudyPage } from "../app/use-study-page";
import { AppShell } from "../layouts/app-shell";
import { Region, SnapshotGate } from "../components/region";
import {
  PathSkeleton,
  ListSkeleton,
  QuizSkeleton,
} from "../components/home-skeleton";
import { Modal } from "../components/modal";
import { LearningPath } from "../features/learning-path/learning-path";
import { LearningDialog } from "../features/learning-path/learning-dialog";
import { Stats } from "../features/progress/stats";
import { ProgressWidgets } from "../features/progress/progress-widgets";
import { UnitProgress } from "../features/progress/unit-progress";
import { PhraseWidget } from "../features/speaking/phrase-widget";
import { SettingsPanel } from "../features/account/settings-panel";
import Quiz from "../features/quiz/quiz";
import QuestionList from "../features/question-bank/question-list";
import Achievements from "../features/achievements/achievements";
export default function StudyPage() {
  const vm = useStudyPage();
  const {
    page,
    manifest,
    model,
    cloud,
    p,
    ready,
    game,
    modal,
    goto,
    pop,
    exit,
    record,
    mark,
    save,
    warn,
    closeSettings,
  } = vm;
  if (game)
    return (
      <Region fallback={<QuizSkeleton exit={exit} />} exit={exit}>
        <Quiz
          member={cloud.user?.id}
          initial={game.voiceMode ?? "interview"}
          practice={(id, version, mode, ms) =>
            record({ kind: "voice-practice", id, version, mode, ms })
          }
          game={game}
          mark={mark}
          exit={exit}
          save={save}
          saved={p.saved}
        />
      </Region>
    );
  const widgets = (
    <>
      <ProgressWidgets {...vm} />
      <PhraseWidget {...vm} />
    </>
  );
  return (
    <AppShell
      page={page}
      goto={goto}
      wrongCount={
        p.wrong.filter((id) => !manifest?.archived?.includes(id)).length
      }
      settings={() => pop("学习设置")}
      stats={<Stats {...vm} />}
      right={page === 4 ? <UnitProgress {...vm} /> : widgets}
      dialog={
        modal ? (
          <Modal title={modal} close={closeSettings}>
            {modal === "学习设置" ? (
              <SettingsPanel {...vm} />
            ) : (
              <LearningDialog {...vm} />
            )}
          </Modal>
        ) : null
      }
    >
      <Region
        key={"center-" + page + ":" + (manifest?.revision ?? "pending")}
        fallback={page === 0 ? <PathSkeleton /> : <ListSkeleton />}
      >
        <SnapshotGate>
          {warn && <p>本次进度仅在当前页面有效，请允许本地存储。</p>}
          {page !== 0 && cloud.progressError && (
            <section className="region-error">
              <p>学习进度暂时无法加载。可浏览题库，恢复后即可练习。</p>
              <button className="link" onClick={cloud.retryProgress}>
                重试
              </button>
            </section>
          )}
          {manifest &&
            model &&
            (page === 0 ? (
              <LearningPath {...vm} />
            ) : page === 4 ? (
              <Achievements {...vm}>{widgets}</Achievements>
            ) : (
              <Region key={"list-" + page} fallback={<ListSkeleton />}>
                <QuestionList
                  {...vm}
                  manifest={manifest}
                  index={model.index}
                  ready={ready}
                  progressError={cloud.progressError}
                  retryProgress={cloud.retryProgress}
                />
              </Region>
            ))}
        </SnapshotGate>
      </Region>
    </AppShell>
  );
}
