"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { findCity } from "./places";
import { api, type Meta, type Place, type User } from "./api";

/** The signed-in user, or null when signed out. */
export function useMe() {
  return useQuery({
    queryKey: ["me"],
    // /auth/session answers 200 with null when signed out (no 401 in every visitor's console).
    queryFn: () => api<User | null>("/auth/session"),
    staleTime: 60_000,
  });
}

/** Locates a typed place for the planner's globe: well-known cities at once, anything else through the API after a pause. */
export function usePlace(name: string) {
  const [q, setQ] = useState(name.trim());
  useEffect(() => {
    const t = setTimeout(() => setQ(name.trim()), findCity(name) ? 0 : 700);
    return () => clearTimeout(t);
  }, [name]);
  const city = findCity(q);
  return useQuery({
    queryKey: ["place", q.toLowerCase()],
    queryFn: () => (city ? Promise.resolve<Place>(city) : api<Place>(`/places?q=${encodeURIComponent(q)}`)),
    enabled: q.length >= 3,
    staleTime: Infinity,
    retry: false,
  });
}

export function useMeta() {
  return useQuery({ queryKey: ["meta"], queryFn: () => api<Meta>("/meta"), staleTime: 5 * 60_000 });
}
