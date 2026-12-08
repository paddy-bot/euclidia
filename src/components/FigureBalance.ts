import { DEFAULT_INK_BALANCE, type InkBalance } from "../engine/ink";
﻿import { createContext } from "react";
import type { ElementConstants } from "../engine/elementalLaws";

export const FigureBalance = createContext<ElementConstants | undefined>(undefined);

export const FigureInkBalance = createContext<InkBalance>(DEFAULT_INK_BALANCE);
