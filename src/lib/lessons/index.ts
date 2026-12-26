import { linuxPermissions01 } from "@/lib/lessons/linux-permissions-01";
import { ohmsLaw01 } from "@/lib/lessons/ohms-law-01";
import { phishingUrls01 } from "@/lib/lessons/phishing-urls-01";
import { pythonValidation01 } from "@/lib/lessons/python-validation-01";
import type { Lesson } from "@/lib/types";

export const LESSONS: Lesson[] = [
  linuxPermissions01,
  pythonValidation01,
  phishingUrls01,
  ohmsLaw01,
];

export function getLessonById(lessonId: string): Lesson | undefined {
  return LESSONS.find((lesson) => lesson.id === lessonId);
}
