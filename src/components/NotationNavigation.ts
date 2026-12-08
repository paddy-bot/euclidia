import { createContext } from "react";

export const NotationNavigation = createContext<{ open: () => void; requested: boolean } | null>(null);
