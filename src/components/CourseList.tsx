import {
  BarChart3,
  ChevronDown,
  ClipboardList,
  ExternalLink,
  Layers,
  Megaphone,
} from "lucide-react";
import type { Course } from "../App";
import type { CourseContentData } from "../services/canvasService";
import AnnouncementPage from "../pages/AnnouncementPage";
import AssignmentPage from "../pages/AssignmentPage";
import ModulePage from "../pages/ModulePage";

export interface CourseListProps {
  courses: Course[];
  courseData: Record<number, CourseContentData>;
  expandedCourseIds: number[];
  expandedSections: string[];
  expandedModulesByCourse: Record<number, number[]>;
  onToggleCourse: (courseId: number) => void;
  onToggleSection: (sectionKey: string) => void;
  onToggleModule: (courseId: number, moduleId: number) => void;
  onNavigationFailure: () => void;
  onNavigationRecovery: () => void;
}

const destinations = [
  { label: "Modules", path: "modules", icon: Layers },
  { label: "Assignments", path: "assignments", icon: ClipboardList },
  { label: "Announcements", path: "announcements", icon: Megaphone },
  { label: "Grades", path: "grades", icon: BarChart3 },
] as const;

type ExpandableSection = "modules" | "assignments" | "announcements";

export default function CourseList({
  courses,
  courseData,
  expandedCourseIds,
  expandedSections,
  expandedModulesByCourse,
  onToggleCourse,
  onToggleSection,
  onToggleModule,
  onNavigationFailure,
  onNavigationRecovery,
}: CourseListProps) {
  const navigateToCanvas = (url: string) => {
    onNavigationRecovery();
    chrome.runtime.sendMessage(
      { type: "NAVIGATE_CANVAS", url },
      (response) => {
        if (chrome.runtime.lastError || !response?.success) {
          onNavigationFailure();
        }
      },
    );
  };

  return (
    <div className="space-y-2">
      {courses.map((course) => {
        const isExpanded = expandedCourseIds.includes(course.id);
        const data = courseData[course.id];

        return (
          <section
            key={course.id}
            className="overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-accent/50"
          >
            <button
              type="button"
              aria-expanded={isExpanded}
              onClick={() => onToggleCourse(course.id)}
              className="group flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-surface-hover"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs text-text-secondary">{course.code}</p>
                <p className="mt-1 line-clamp-2 text-sm font-medium leading-snug">
                  {course.name}
                </p>
              </div>
              <ChevronDown
                size={18}
                className={`shrink-0 text-text-muted transition-transform group-hover:text-accent ${isExpanded ? "rotate-180" : ""}`}
              />
            </button>

            {isExpanded && (
              <div className="border-t border-border p-2">
                {destinations
                  .filter(({ path }) => !(course.isFinished && path === "announcements"))
                  .map(({ label, path, icon: DestinationIcon }) => {
                  const isExpandable = path !== "grades";
                  const section = isExpandable ? path as ExpandableSection : null;
                  const sectionKey = `${course.id}-${path}`;
                  const isSectionOpen = expandedSections.includes(sectionKey);
                  const canvasUrl = `https://rmit.instructure.com/courses/${course.id}/${path}`;

                  return (
                    <div key={path} className="border-b border-border last:border-b-0">
                      <div className="flex items-center gap-1 rounded-lg hover:bg-surface-hover">
                        <button
                          type="button"
                          aria-expanded={isExpandable ? isSectionOpen : undefined}
                          onClick={() => section ? onToggleSection(sectionKey) : navigateToCanvas(canvasUrl)}
                          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-2 text-left"
                        >
                          <DestinationIcon size={17} className="shrink-0 text-accent" />
                          <span className="flex-1 text-sm font-medium">{label}</span>
                          {isExpandable && (
                            <ChevronDown
                              size={16}
                              className={`text-text-muted transition-transform ${isSectionOpen ? "rotate-180" : ""}`}
                            />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateToCanvas(canvasUrl)}
                          title={`Open ${label} in Canvas`}
                          aria-label={`Open ${label} in Canvas`}
                          className="mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-muted transition hover:bg-accent/10 hover:text-accent"
                        >
                          <ExternalLink size={15} />
                        </button>
                      </div>

                      {isSectionOpen && data && section === "modules" && (
                        <ModulePage
                          course={course}
                          modules={data.modules}
                          error={data.errors.modules}
                          expandedModuleIds={expandedModulesByCourse[course.id] ?? []}
                          onToggleModule={(moduleId) => onToggleModule(course.id, moduleId)}
                        />
                      )}
                      {isSectionOpen && data && section === "assignments" && (
                        <AssignmentPage course={course} assignments={data.assignments} error={data.errors.assignments} />
                      )}
                      {isSectionOpen && data && section === "announcements" && (
                        <AnnouncementPage course={course} announcements={data.announcements} error={data.errors.announcements} />
                      )}
                    </div>
                  );
                  })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
