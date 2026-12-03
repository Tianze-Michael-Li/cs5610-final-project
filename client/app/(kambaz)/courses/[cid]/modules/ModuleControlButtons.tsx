import * as client from "../../client";
import { FaCheckCircle, FaPencilAlt, FaTrash } from "react-icons/fa";
import { BsPlus } from "react-icons/bs";
import { IoEllipsisVertical } from "react-icons/io5";
import { useModulesStore } from "../../../store/modulesStore";
import { useAccountContext } from "../../../account/AccountContext";

export default function ModuleControlButtons({ moduleId }: { moduleId: string }) {
  const deleteModule = useModulesStore((state) => state.deleteModule);
  const editModule = useModulesStore((state) => state.editModule);
  const { currentUser } = useAccountContext();
  if (currentUser?.role !== "FACULTY") return null;

  const onDelete = async () => {
    try {
      await client.deleteModule(moduleId);
      deleteModule(moduleId);
    } catch {
      window.alert("Unable to delete the module.");
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Edit module" className="inline-flex cursor-pointer border-0 bg-transparent p-0 text-blue-600"
        onClick={() => editModule(moduleId)}>
        <FaPencilAlt aria-hidden />
      </button>
      <button type="button" aria-label="Delete module" className="inline-flex cursor-pointer border-0 bg-transparent p-0 text-red-600"
        onClick={onDelete}>
        <FaTrash aria-hidden />
      </button>
      <FaCheckCircle className="text-green-600" />
      <BsPlus className="text-3xl" />
      <IoEllipsisVertical className="text-xl" />
    </div>
  );
}
