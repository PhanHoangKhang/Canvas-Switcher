import type { CanvasCourse } from "../types/course";

async function requestCourses(includeCompleted: boolean): Promise<CanvasCourse[]> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { type: "GET_COURSES", includeCompleted },
      (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }

        if (!response?.success) {
          reject(new Error(response?.error ?? "Failed to fetch courses"));
          return;
        }

        resolve(response.data);
      },
    );
  });
}

export function getCourses(): Promise<CanvasCourse[]> {
  return requestCourses(false);
}

export function getAllCourses(): Promise<CanvasCourse[]> {
  return requestCourses(true);
}
