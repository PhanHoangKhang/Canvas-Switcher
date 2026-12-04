import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Search } from "lucide-react";
import CourseList, { type CourseListProps } from "../components/CourseList";

interface AllCoursesPageProps extends CourseListProps {
  scrollPosition: number;
  onScrollPositionChange: (position: number) => void;
  onBackToHome: () => void;
}

export default function AllCoursesPage({
  scrollPosition,
  onScrollPositionChange,
  onBackToHome,
  ...courseListProps
}: AllCoursesPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const restoredScroll = useRef(false);
  const { courses } = courseListProps;

  const filteredCourses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return courses;

    return courses.filter((course) =>
      course.code.toLowerCase().includes(query) ||
      course.name.toLowerCase().includes(query),
    );
  }, [courses, searchQuery]);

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

  return (
    <main className="min-h-screen bg-background p-4 pb-20 pt-20">
      <button
        type="button"
        onClick={onBackToHome}
        className="mb-3 inline-flex items-center gap-2 rounded-lg text-sm font-bold text-accent transition hover:underline"
      >
        <ArrowLeft size={17} />
        Back to Home
      </button>

      <div className="mb-4 flex items-end justify-between gap-3">
        <h1 className="text-lg font-extrabold">All Courses</h1>
        <span className="shrink-0 text-xs text-text-secondary">
          {searchQuery.trim()
            ? `${filteredCourses.length} of ${courses.length} courses`
            : `${courses.length} courses`}
        </span>
      </div>

      <label className="mb-4 flex items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 focus-within:border-accent">
        <Search size={19} className="shrink-0 text-text-muted" />
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Search by course name or code"
          aria-label="Search courses by name or code"
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:font-[inherit] placeholder:text-text-muted"
        />
      </label>

      {filteredCourses.length > 0 ? (
        <CourseList {...courseListProps} courses={filteredCourses} />
      ) : (
        <div className="rounded-xl border border-border bg-surface px-4 py-10 text-center">
          <p className="text-sm font-semibold text-text-primary">
            {courses.length === 0 ? "No courses available" : "No matching courses"}
          </p>
          <p className="mt-1 text-sm text-text-secondary">
            {courses.length === 0
              ? "Your available Canvas courses will appear here."
              : "Try another course name or code."}
          </p>
        </div>
      )}
    </main>
  );
}
