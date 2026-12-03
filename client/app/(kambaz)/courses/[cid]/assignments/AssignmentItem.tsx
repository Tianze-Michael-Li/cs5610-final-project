import Link from "next/link";
import { FaFileAlt, FaTrash } from "react-icons/fa";
import { useAccountContext } from "../../../account/AccountContext";

export default function AssignmentItem({
  cid, aid, title, details, onDelete,
}: {
  cid: string;
  aid: string;
  title: string;
  details: string;
  onDelete: () => void;
}) {
  const { currentUser } = useAccountContext();
  const canManage = currentUser?.role === "FACULTY";
  return (
    <li className="wd-assignment-list-item mb-3 flex gap-3 border border-neutral-300 border-l-[3px] border-l-green-600 bg-white p-3">
      <FaFileAlt className="mt-1 shrink-0 text-xl text-green-700" />
      <div className="grow">
        {canManage ? <Link
          href={`/courses/${cid}/assignments/${aid}`}
          className="wd-assignment-link font-semibold text-neutral-900 no-underline"
        >
          {title}
        </Link> : <span className="font-semibold">{title}</span>}
        <div className="mt-1 text-sm text-neutral-600">{details}</div>
      </div>
      {canManage && <button
        type="button"
        aria-label={`Delete ${title}`}
        className="wd-delete-assignment inline-flex items-center gap-1 self-start rounded bg-red-600 px-2 py-1 text-sm text-white"
        onClick={onDelete}
      >
        <FaTrash /> Delete
      </button>}
    </li>
  );
}
