import {
  ClipboardList,
  ExternalLink,
} from "lucide-react";
import type { Course } from "../App";
import type { CourseAssignment } from "../services/canvasService";

interface Props {
  course: Course;
  assignments: CourseAssignment[];
  error?: string;
}

function formatDueDate(dueAt?: string | null) {
  if (!dueAt) return "No due date";

  const date = new Date(dueAt);
  if (Number.isNaN(date.getTime())) return "No due date";

  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function AssignmentPage({
  course,
  assignments,
  error,
}: Props) {
  const openAssignment = (assignment: CourseAssignment) => {
    chrome.runtime.sendMessage({
      type: "NAVIGATE_CANVAS",
      url:
        assignment.html_url ??
        `https://rmit.instructure.com/courses/${course.id}/assignments/${assignment.id}`,
    });
  };

  return (
    <div className="space-y-2 px-2 pb-3 pt-1">
      {error && (
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-sm font-medium">Unable to load assignments</p>
          <p className="mt-2 break-words text-xs text-text-secondary">{error}</p>
        </div>
      )}

      {!error && assignments.length === 0 && (
        <div className="py-10 text-center text-sm text-text-secondary">
          No assignments found.
        </div>
      )}

      {!error && assignments.length > 0 && (
        <div className="divide-y divide-border">
          {assignments.map((assignment) => (
            <button
              key={assignment.id}
              onClick={() => openAssignment(assignment)}
              className="flex w-full items-start gap-3 p-3 text-left transition hover:bg-surface-hover"
            >
              <ClipboardList size={18} className="shrink-0 text-accent" />
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-medium leading-snug">
                  {assignment.name}
                </p>
                <p className="mt-1 text-xs text-text-secondary">
                  Due: {formatDueDate(assignment.due_at)}
                </p>
              </div>
              <ExternalLink size={15} className="mt-0.5 shrink-0 text-text-muted" />
            </button>
          ))}
        </div>
      )}

    </div>
  );
}
