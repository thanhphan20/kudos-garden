"use client";

import { createContext, useContext } from "react";

// Previews outside GardenWelcome can still start immediately.
export const GardenStartupContext = createContext(true);

export function useGardenStartupReady() {
  return useContext(GardenStartupContext);
}
