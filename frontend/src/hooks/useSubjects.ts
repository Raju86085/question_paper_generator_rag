import { useEffect, useState } from "react";
import { getSubjects, type Subject } from "../api/subjects";
export function useSubjects() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    getSubjects()
      .then((items) => {
        if (active) setSubjects(items);
      })
      .catch((reason: unknown) => {
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to load subjects.",
          );
      });
    return () => {
      active = false;
    };
  }, []);
  return { subjects, error };
}
