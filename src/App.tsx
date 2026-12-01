
import { useCallback, useEffect, useRef, useState } from "react";

import HomePage from "./pages/HomePage";
import AllCoursesPage from "./pages/AllCoursesPage";
import logo from "./assets/logo.png";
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

interface PanelCache {
  courses: Course[];
  allCourses: Course[];
  courseData: Record<number, CourseContentData>;
  expandedCourseIds: number[];
  expandedSections: string[];
  expandedModulesByCourse: Record<number, number[]>;
  scrollPosition: number;
  currentPage: "home" | "allCourses";
  savedAt: number;
}

const CACHE_KEY = "canvasSwitcherCache";
const TERMS_VERSION = "2026-12-01";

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
    localStorage.getItem("canvas-switcher-terms-version") === TERMS_VERSION
  );
}

export default function App() {
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(getAcceptedTerms);
  const [showTerms, setShowTerms] = useState(!getAcceptedTerms());
  const [termsChecked, setTermsChecked] = useState(false);

  const [appState, setAppState] = useState<AppState>("loading");

  const [courses, setCourses] = useState<Course[]>([]);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [courseData, setCourseData] = useState<
    Record<number, CourseContentData>
  >({});

  const [expandedCourseIds, setExpandedCourseIds] = useState<number[]>([]);
  const [expandedSections, setExpandedSections] = useState<string[]>([]);
  const [expandedModulesByCourse, setExpandedModulesByCourse] = useState<Record<number, number[]>>({});
  const [scrollPosition, setScrollPosition] = useState(0);
  const [currentPage, setCurrentPage] = useState<"home" | "allCourses">("home");

  const [loadProgress, setLoadProgress] = useState(0);
  const [loadMessage, setLoadMessage] = useState(
    "Checking your Canvas session...",
  );

  const [isChecking, setIsChecking] = useState(false);
  const [navigationError, setNavigationError] = useState(false);

  const initialLoadStarted = useRef(false);
  const cacheHydrated = useRef(false);

  // Save current UI/data state into session storage.
  useEffect(() => {
    if (!cacheHydrated.current || appState !== "authenticated") return;

    const cache: PanelCache = {
      courses,
      allCourses,
      courseData,
      expandedCourseIds,
      expandedSections,
      expandedModulesByCourse,
      scrollPosition,
      currentPage,
      savedAt: Date.now(),
    };

    chrome.storage.session.set({ [CACHE_KEY]: cache });
  }, [
    appState,
    courses,
    allCourses,
    courseData,
    expandedCourseIds,
    expandedSections,
    expandedModulesByCourse,
    scrollPosition,
    currentPage,
  ]);

  const checkCanvasSession = useCallback(async () => {
    setLoadProgress(0);
    setLoadMessage("Checking your Canvas session...");
    setNavigationError(false);

    try {
      const canvasCourses = await getCourses();
      const mappedAllCourses: Course[] = canvasCourses.map((course) => ({
        id: course.id,
        name: course.name,
        code: course.course_code,
      }));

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

      const mappedCourses: Course[] = availableCourses.map((course) => ({
        id: course.id,
        name: course.name,
        code: course.course_code,
      }));

      setAllCourses(mappedAllCourses);
      setCourses(mappedCourses);

      const initialData = Object.fromEntries(
        mappedAllCourses.map((course) => [
          course.id,
          emptyCourseData(),
        ]),
      ) as Record<number, CourseContentData>;

      setCourseData(initialData);

      const tasks: LoadTask[] = [];

      mappedAllCourses.forEach((course) => {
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
                updated.assignments = value as CourseAssignment[];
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
    } catch {
      setAppState("login");
    } finally {
      setIsChecking(false);
    }
  }, []);

  // Restore cached data when the panel is opened again.
  useEffect(() => {
    if (!hasAcceptedTerms || initialLoadStarted.current) return;

    initialLoadStarted.current = true;

    const initialize = async () => {
      try {
        const result = await chrome.storage.session.get(CACHE_KEY);
        const cache = result[CACHE_KEY] as PanelCache | undefined;

        if (
          cache &&
          Array.isArray(cache.courses) &&
          Array.isArray(cache.allCourses)
        ) {
          setCourses(cache.courses);
          setAllCourses(cache.allCourses);
          setCourseData(cache.courseData ?? {});
          setExpandedCourseIds(cache.expandedCourseIds ?? []);
          setExpandedSections(cache.expandedSections ?? []);
          setExpandedModulesByCourse(cache.expandedModulesByCourse ?? {});
          setScrollPosition(cache.scrollPosition ?? 0);
          setCurrentPage(cache.currentPage ?? "home");

          setAppState("authenticated");
          setLoadProgress(100);
          setLoadMessage("Restored from cache.");
          cacheHydrated.current = true;
          return;
        }
      } catch {
        // If cache restoration fails, fetch data normally.
      }

      cacheHydrated.current = true;
      await checkCanvasSession();
    };

    void initialize();
  }, [hasAcceptedTerms, checkCanvasSession]);

  const refreshCanvasSession = useCallback(() => {
    setIsChecking(true);
    setNavigationError(false);
    setAllCourses([]);
    setCourses([]);
    setCourseData({});
    setExpandedCourseIds([]);
    setExpandedSections([]);
    setExpandedModulesByCourse({});
    setScrollPosition(0);
    setCurrentPage("home");
    window.scrollTo(0, 0);
    void chrome.storage.session.remove(CACHE_KEY);
    setAppState("loading");
    cacheHydrated.current = true;

    void checkCanvasSession();
  }, [checkCanvasSession]);

  useEffect(() => {
    const handleCanvasSessionExpired = (message: { type?: string }) => {
      if (message.type !== "CANVAS_SESSION_EXPIRED") return;

      setNavigationError(true);
      setAppState("login");
      setCourses([]);
      setAllCourses([]);
      setCourseData({});
      setExpandedCourseIds([]);
      setExpandedSections([]);
      setExpandedModulesByCourse({});
      setScrollPosition(0);
      setCurrentPage("home");
      window.scrollTo(0, 0);
      void chrome.storage.session.remove(CACHE_KEY);
    };

    chrome.runtime.onMessage.addListener(handleCanvasSessionExpired);
    return () => {
      chrome.runtime.onMessage.removeListener(handleCanvasSessionExpired);
    };
  }, []);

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

  const toggleModule = (courseId: number, moduleId: number) => {
    setExpandedModulesByCourse((current) => {
      const expandedModuleIds = current[courseId] ?? [];
      return {
        ...current,
        [courseId]: expandedModuleIds.includes(moduleId)
          ? expandedModuleIds.filter((id) => id !== moduleId)
          : [...expandedModuleIds, moduleId],
      };
    });
  };

  const handleNavigationFailure = () => {
    setNavigationError(true);
  };

  const handleNavigationRecovery = () => {
    setNavigationError(false);
  };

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
      {hasAcceptedTerms && !showTerms && appState === "authenticated" && (
        <header className="fixed inset-x-0 top-0 z-50 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 shadow-sm backdrop-blur">
          <div className="flex min-w-0 items-center gap-3">
            <img src={logo} alt="" className="h-10 w-10 shrink-0 object-contain" />
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold">Canvas Switcher</h1>
              <p className="truncate text-xs text-text-secondary">Navigate Canvas faster, one click away.</p>
            </div>
          </div>
          <RefreshButton
            onClick={refreshCanvasSession}
            isLoading={isChecking}
          />
        </header>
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
        <StartterPage
          onReload={refreshCanvasSession}
        />
      ) : null}

      {!showTerms && appState === "authenticated" && !navigationError && currentPage === "home" && (
        <HomePage
          courses={courses}
          courseData={courseData}
          expandedCourseIds={expandedCourseIds}
          expandedSections={expandedSections}
          expandedModulesByCourse={expandedModulesByCourse}
          scrollPosition={scrollPosition}
          onToggleCourse={toggleCourse}
          onToggleSection={toggleSection}
          onToggleModule={toggleModule}
          onScrollPositionChange={setScrollPosition}
          onViewAllCourses={() => setCurrentPage("allCourses")}
          onNavigationFailure={handleNavigationFailure}
          onNavigationRecovery={handleNavigationRecovery}
        />
      )}

      {!showTerms && appState === "authenticated" && !navigationError && currentPage === "allCourses" && (
        <AllCoursesPage
          courses={allCourses}
          courseData={courseData}
          expandedCourseIds={expandedCourseIds}
          expandedSections={expandedSections}
          expandedModulesByCourse={expandedModulesByCourse}
          onToggleCourse={toggleCourse}
          onToggleSection={toggleSection}
          onToggleModule={toggleModule}
          onNavigationFailure={handleNavigationFailure}
          onNavigationRecovery={handleNavigationRecovery}
          onBackToHome={() => setCurrentPage("home")}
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
