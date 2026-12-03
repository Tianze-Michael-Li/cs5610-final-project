"use client";

import Modules from "../modules/page";
import CourseStatus from "./Status";
import { useAccountContext } from "../../../account/AccountContext";

export default function Home() {
  const { currentUser } = useAccountContext();
  return (
    <div id="wd-home" className="flex gap-4">
      <div className="min-w-0 flex-1">
        <Modules />
      </div>
      {currentUser?.role === "FACULTY" && <div className="hidden w-[250px] shrink-0 lg:block">
        <CourseStatus />
      </div>}
    </div>
  );
}
