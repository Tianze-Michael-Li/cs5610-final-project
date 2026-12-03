import { ReactNode } from "react";
import "./kambaz.css";
import KambazNavigation from "./Navigation";
import Session from "./account/Session";
import CourseData from "./courses/CourseData";
import { AccountProvider } from "./account/AccountContext";

export default function KambazLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <AccountProvider>
      <Session>
        <div id="wd-kambaz" className="font-sans">
          <KambazNavigation />
          <div className="wd-main-content-offset p-3">
            <CourseData>{children}</CourseData>
          </div>
        </div>
      </Session>
    </AccountProvider>
  );
}
