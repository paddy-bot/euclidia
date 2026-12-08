import { createContext } from "react";
import type { GameSettings } from "./game";

export const MaterialDescriptions = createContext<GameSettings["materialDescriptions"]>({});
