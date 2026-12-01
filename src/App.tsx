
import { useCallback, useEffect, useRef, useState } from "react";

import HomePage from "./pages/HomePage";
import StartterPage from "./components/StartterPage";
import LoadingPage from "./components/LoadingPage";
import RefreshButton from "./components/RefreshButton";
import TermsPage from "./pages/TermsPage";

import { getCourses } from "./services/courseService";
import {
  getCourseAnnouncements,
  getCourseAssignments,
  getCourseModules,
  type CourseAnnouncement,
  type CourseAssignment,
  type CourseContentData,
  type CourseModule,
} from "./services/canvasService";

export type AppState = "loading" | "login" | "authenticated";

export interface Course {
  id: number;
  name: string;
  code: string;
}

type LoadTask =
  | {
      courseId: number;
      key: "modules";
      load: () => Promise<CourseModule[]>;
    }
  | {
      courseId: number;
      key: "assignments";
      load: () => Promise<CourseAssignment[]>;
    }
  | {
      courseId: number;
      key: "announcements";
      load: () => Promise<CourseAnnouncement[]>;
    };

interface UIState {
  expandedCourseIds: number[];
  expandedSections: string[];
  scrollPosition: number;
}

const UI_STATE_KEY = "canvasSwitcherUIState";
const TERMS_VERSION = "2026-11-27";

function emptyCourseData(): CourseContentData {
  return {
    modules: [],
    assignments: [],
    announcements: [],
    errors: {},
  };
}

function getAcceptedTerms(): boolean {
  return (
    localStorage.getItem("canvas-switcher-terms-version") ===
    TERMS_VERSION
  );
}

export default function App() {
  const [hasAcceptedTerms, setHasAcceptedTerms] =
    useState(getAcceptedTerms);

  const [showTerms, setShowTerms] = useState(!getAcceptedTerms());
  const [termsChecked, setTermsChecked] = useState(false);

  const [appState, setAppState] = useState<AppState>("loading");

  // Canvas data is always fetched fresh.
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseData, setCourseData] = useState<
    Record<number, CourseContentData>
  >({});

  // Persisted UI state.
  const [expandedCourseIds, setExpandedCourseIds] = useState<number[]>([]);
  const [expandedSections, setExpandedSections] = useState<string[]>([]);
  const [scrollPosition, setScrollPosition] = useState(0);

  const [uiStateLoaded, setUiStateLoaded] = useState(false);

  const [loadProgress, setLoadProgress] = useState(0);
  const [loadMessage, setLoadMessage] = useState(
    "Checking your Canvas session...",
  );

  const [isChecking, setIsChecking] = useState(false);
  const [navigationError, setNavigationError] = useState(false);

  const initializationStarted = useRef(false);
  const dataFetchStarted = useRef(false);

  // Restore persisted UI state.
  useEffect(() => {
    if (!hasAcceptedTerms || initializationStarted.current) {
      return;
    }

    initializationStarted.current = true;

    const restoreUIState = async () => {
      let restoredState: UIState | undefined;

      try {
        const result = await chrome.storage.session.get(UI_STATE_KEY);

        restoredState = result[UI_STATE_KEY] as
          | UIState
          | undefined;
      } catch (error) {
        console.error("Failed to restore UI state:", error);
      }

      // State updates happen after the asynchronous storage operation.
      if (restoredState) {
        setExpandedCourseIds(
          restoredState.expandedCourseIds ?? [],
        );

        setExpandedSections(
          restoredState.expandedSections ?? [],
        );

        setScrollPosition(
          restoredState.scrollPosition ?? 0,
        );
      }

      setUiStateLoaded(true);
    };

    void restoreUIState();
  }, [hasAcceptedTerms]);

  // Persist UI state only.
  useEffect(() => {
    if (!uiStateLoaded) return;

    const uiState: UIState = {
      expandedCourseIds,
      expandedSections,
      scrollPosition,
    };

    void chrome.storage.session.set({
      [UI_STATE_KEY]: uiState,
    });
  }, [
    uiStateLoaded,
    expandedCourseIds,
    expandedSections,
    scrollPosition,
  ]);

  const checkCanvasSession = useCallback(async () => {
    setLoadProgress(0);
    setLoadMessage("Checking your Canvas session...");
    setNavigationError(false);
    setIsChecking(true);

    try {
      const canvasCourses = await getCourses();

      const now = new Date();

      const availableCourses = canvasCourses.filter((course) => {
        const isStarted =
          !course.start_at || new Date(course.start_at) <= now;

        const isNotEnded =
          !course.end_at || new Date(course.end_at) >= now;

        return (
          course.workflow_state === "available" &&
          isStarted &&
          isNotEnded
        );
      });

      const mappedCourses: Course[] = availableCourses.map(
        (course) => ({
          id: course.id,
          name: course.name,
          code: course.course_code,
        }),
      );

      setCourses(mappedCourses);

      // Reset data before loading fresh data.
      const initialData = Object.fromEntries(
        mappedCourses.map((course) => [
          course.id,
          emptyCourseData(),
        ]),
      ) as Record<number, CourseContentData>;

      setCourseData(initialData);

      const tasks: LoadTask[] = [];

      mappedCourses.forEach((course) => {
        tasks.push(
          {
            courseId: course.id,
            key: "modules",
            load: () => getCourseModules(course.id),
          },
          {
            courseId: course.id,
            key: "assignments",
            load: () => getCourseAssignments(course.id),
          },
          {
            courseId: course.id,
            key: "announcements",
            load: () => getCourseAnnouncements(course.id),
          },
        );
      });

      const totalSteps = tasks.length + 1;

      setLoadProgress(Math.round((1 / totalSteps) * 100));

      setLoadMessage(
        tasks.length > 0
          ? `Loaded courses. Preparing ${tasks.length} course data sets...`
          : "No active courses to load.",
      );

      let nextTaskIndex = 0;
      let completedTasks = 0;

      const runWorker = async () => {
        while (nextTaskIndex < tasks.length) {
          const task = tasks[nextTaskIndex++];

          try {
            const value = await task.load();

            setCourseData((current) => {
              const data =
                current[task.courseId] ?? emptyCourseData();

              const updated: CourseContentData = {
                ...data,
                errors: { ...data.errors },
              };

              if (task.key === "modules") {
                updated.modules = value as CourseModule[];
              }

              if (task.key === "assignments") {
                updated.assignments =
                  value as CourseAssignment[];
              }

              if (task.key === "announcements") {
                updated.announcements =
                  value as CourseAnnouncement[];
              }

              delete updated.errors[task.key];

              return {
                ...current,
                [task.courseId]: updated,
              };
            });
          } catch (error) {
            const message =
              error instanceof Error
                ? error.message
                : `Failed to load ${task.key}`;

            setCourseData((current) => {
              const data =
                current[task.courseId] ?? emptyCourseData();

              return {
                ...current,
                [task.courseId]: {
                  ...data,
                  errors: {
                    ...data.errors,
                    [task.key]: message,
                  },
                },
              };
            });
          } finally {
            completedTasks += 1;

            setLoadProgress(
              Math.round(
                ((completedTasks + 1) / totalSteps) * 100,
              ),
            );

            setLoadMessage(
              `Loaded ${completedTasks} of ${tasks.length} course data sets...`,
            );
          }
        }
      };

      await Promise.all(
        Array.from(
          { length: Math.min(4, tasks.length) },
          () => runWorker(),
        ),
      );

      setLoadProgress(100);
      setLoadMessage("Everything is ready.");

      setAppState("authenticated");
      setNavigationError(false);
    } catch (error) {
      console.error("Failed to check Canvas session:", error);
      setAppState("login");
    } finally {
      setIsChecking(false);
    }
  }, []);

  // Start Canvas fetching after UI restoration.
  useEffect(() => {
    if (
      !hasAcceptedTerms ||
      !uiStateLoaded ||
      dataFetchStarted.current
    ) {
      return;
    }

    dataFetchStarted.current = true;

    const startFetching = async () => {
      // Defer startup to an async continuation.
      await Promise.resolve();

      await checkCanvasSession();
    };

    void startFetching();
  }, [hasAcceptedTerms, uiStateLoaded, checkCanvasSession]);

  // Manual refresh.
  const refreshCanvasSession = useCallback(() => {
    setAppState("loading");

    void checkCanvasSession();
  }, [checkCanvasSession]);

  const acceptTerms = () => {
    if (!termsChecked) return;

    localStorage.setItem(
      "canvas-switcher-terms-version",
      TERMS_VERSION,
    );

    setHasAcceptedTerms(true);
    setShowTerms(false);
  };

  const toggleCourse = (courseId: number) => {
    setExpandedCourseIds((current) =>
      current.includes(courseId)
        ? current.filter((id) => id !== courseId)
        : [...current, courseId],
    );
  };

  const toggleSection = (sectionKey: string) => {
    setExpandedSections((current) =>
      current.includes(sectionKey)
        ? current.filter((item) => item !== sectionKey)
        : [...current, sectionKey],
    );
  };

  const handleNavigationFailure = () => {
    setNavigationError(true);
  };

  const handleNavigationRecovery = () => {
    setNavigationError(false);
  };

  if (
    hasAcceptedTerms &&
    !uiStateLoaded &&
    !showTerms
  ) {
    return (
      <LoadingPage
        progress={0}
        message="Restoring your session..."
      />
    );
  }

  if (
    hasAcceptedTerms &&
    appState === "loading" &&
    !showTerms
  ) {
    return (
      <LoadingPage
        progress={loadProgress}
        message={loadMessage}
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-background pb-14 text-text-primary">
      {hasAcceptedTerms && !showTerms && (
        <div className="absolute right-3 top-3 z-50">
          <RefreshButton
            onClick={refreshCanvasSession}
            isLoading={isChecking}
          />
        </div>
      )}

      {showTerms ? (
        <TermsPage
          isGate={!hasAcceptedTerms}
          checked={termsChecked}
          onCheckedChange={setTermsChecked}
          onAgree={acceptTerms}
          onClose={() => setShowTerms(false)}
        />
      ) : appState === "login" || navigationError ? (
        <StartterPage onReload={refreshCanvasSession} />
      ) : null}

      {!showTerms &&
        appState === "authenticated" &&
        !navigationError && (
          <HomePage
            courses={courses}
            courseData={courseData}
            expandedCourseIds={expandedCourseIds}
            expandedSections={expandedSections}
            scrollPosition={scrollPosition}
            onToggleCourse={toggleCourse}
            onToggleSection={toggleSection}
            onScrollPositionChange={setScrollPosition}
            onNavigationFailure={handleNavigationFailure}
            onNavigationRecovery={handleNavigationRecovery}
          />
        )}

      <footer className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-center gap-3 border-t border-border bg-background px-4 py-3 text-xs text-text-secondary shadow-[0_-2px_8px_rgba(0,0,0,0.04)]">
        <span className="text-text-secondary">
          Canvas Switcher
        </span>

        <span aria-hidden="true" className="text-border">
          ·
        </span>

        <button
          type="button"
          className="font-semibold text-accent underline-offset-4 hover:underline"
          onClick={() => setShowTerms(true)}
        >
          Terms of Use &amp; Privacy
        </button>
      </footer>
    </div>
  );
}
