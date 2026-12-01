import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import CourseList, { type CourseListProps } from "../components/CourseList";

interface HomePageProps extends CourseListProps {
  scrollPosition: number;
  onScrollPositionChange: (position: number) => void;
  onViewAllCourses: () => void;
}

export default function HomePage({
  scrollPosition,
  onScrollPositionChange,
  onViewAllCourses,
  ...courseListProps
}: HomePageProps) {
  const restoredScroll = useRef(false);

  useEffect(() => {
    if (restoredScroll.current) return;
    restoredScroll.current = true;
    window.scrollTo({ top: scrollPosition, behavior: "auto" });
  }, [scrollPosition]);

  useEffect(() => {
    const handleScroll = () => onScrollPositionChange(window.scrollY);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [onScrollPositionChange]);

  const { courses } = courseListProps;

  return (
    <main className="min-h-screen bg-background p-4 pb-20 pt-20">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Current Courses</h2>
        <span className="text-xs text-text-muted">{courses.length}</span>
      </div>

      {courses.length === 0 ? (
        <div className="py-10 text-center text-sm text-text-secondary">
          No courses found.
        </div>
      ) : (
        <CourseList {...courseListProps} />
      )}

      <button
        type="button"
        onClick={onViewAllCourses}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-sm font-bold text-accent transition hover:border-accent/50 hover:bg-surface-hover"
      >
        View all courses
        <ArrowRight size={16} />
      </button>
    </main>
  );
}
