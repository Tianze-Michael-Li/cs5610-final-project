"use client";

import { create } from "zustand";
import type { User } from "../account/AccountContext";

type PeopleStore = {
  users: User[];
  addUser: (user: User) => void;
};

export const usePeopleStore = create<PeopleStore>((set) => ({
  users: [],
  addUser: (user) => set((state) => ({ users: [...state.users, user] })),
}));
