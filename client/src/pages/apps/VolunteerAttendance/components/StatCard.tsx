import React from "react";
import type { StatCardProps } from "@/interface/volunteerAttendanceInterface";

const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  bg,
  iconColor,
}) => {
  const borderMap: Record<string, string> = {
    "bg-blue-100": "border-blue-500",
    "bg-green-100": "border-green-500",
    "bg-rose-100": "border-rose-500",
    "bg-yellow-100": "border-yellow-500",
    "bg-purple-100": "border-purple-500",
  };
  const bgMap: Record<string, string> = {
    "bg-blue-100": "bg-blue-100 dark:bg-blue-900/50",
    "bg-green-100": "bg-green-100 dark:bg-green-900/50",
    "bg-rose-100": "bg-rose-100 dark:bg-rose-900/50",
    "bg-yellow-100": "bg-yellow-100 dark:bg-yellow-900/50",
    "bg-purple-100": "bg-purple-100 dark:bg-purple-900/50",
  };

  return (
    <div className={`card border-b-4 ${borderMap[bg] || "border-gray-400"}`}>
      <div className="p-5">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-gray-500 text-sm dark:text-gray-400 mb-1">
              {label}
            </p>
            <h3 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
              {value}
            </h3>
          </div>
          <div
            className={`w-14 h-14 rounded-2xl inline-flex items-center justify-center ${bgMap[bg] || bg}`}
          >
            <i className={`${icon} text-3xl ${iconColor}`} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatCard;
