"use client";

import { useEffect, useState } from "react";
import * as client from "../../client";
import { useParams } from "next/navigation";
import Module from "./Module";
import ModulesControls from "./ModulesControls";
import { useModulesStore } from "../../../store/modulesStore";

export default function Modules() {
  const { cid } = useParams<{ cid: string }>();
  const modules = useModulesStore((state) => state.modules);
  const setModules = useModulesStore((state) => state.setModules);
  const [loadedCourse, setLoadedCourse] = useState("");
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    let active = true;
    client.findModulesForCourse(cid).then((modules) => {
      if (!active) return;
      setModules(modules);
      setLoadedCourse(cid);
      setLoadError("");
    }).catch(() => { if (active) setLoadError("Unable to load modules."); });
    return () => { active = false; };
  }, [cid, setModules]);
  if (loadError) return <p role="alert">{loadError}</p>;
  if (loadedCourse !== cid) return <p role="status">Loading modules…</p>;
  return (
    <div>
      <ModulesControls />
      <ul id="wd-modules" className="m-0 list-none p-0">
        {modules.filter((module) => module.course === cid).map((module) => (
          <Module key={module._id} module={module} />
        ))}
      </ul>
    </div>
  );
}
