"use client";
import React, { useEffect } from "react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useAuthContext } from "@/context/AuthContext";
import Activity from "@/components/molecues/dashboard/RecentAct";
import Chat from "@/components/molecues/dashboard/Messages";
import Chart from "@/components/molecues/dashboard/Chart";
import { fetchReports } from "@/services/reports";
import { useMyAccess } from "@/hooks/api/admin/access";
import instance from "@/hooks/initializers/useAxiosDefaults";
import env from "@/config/env";
import Statistics from "@/components/molecues/dashboard/MetricCards";

type Period = "This Week" | "This Month" | "This Year";

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The period's dates (to today) and how the chart groups it. */
const periodRange = (period: Period) => {
  const today = new Date();
  const start = new Date(today);
  if (period === "This Week") start.setDate(today.getDate() - ((today.getDay() + 6) % 7)); // Monday
  if (period === "This Month") start.setDate(1);
  if (period === "This Year") start.setMonth(0, 1);
  return { start: ymd(start), end: ymd(today), groupBy: period === "This Year" ? "month" : "day" };
};

/** Dashboard home: figures and chart (Reports & Analytics), recent paid
 *  bookings (Bookings) and latest support messages (Chat / Support & Tickets).
 *  Each part shows only for roles that open it. */
const page = () => {
  const APP_STATE = useAuthContext();
  const accessToken = APP_STATE?.accessToken;
  const access = useMyAccess();
  const can = access?.can;
  const showMessages = Boolean(can?.chat || can?.tickets);
  const [activity, setActivity] = useState<ActivityProps[]>([]);
  const [messages, setMessages] = useState<MessageProps[]>([]);
  const [summary, setSummary] = useState<HomeSummary | null>(null);
  const [trend, setTrend] = useState<WeeklyDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOption, setSelectedOption] = useState<string>("This Week");

  useEffect(() => {
    if (!accessToken || !access) return;
    let live = true;
    const { start, end, groupBy } = periodRange(selectedOption as Period);
    const label = (raw: string) => {
      const d = new Date(raw);
      if (isNaN(d.getTime())) return raw;
      return groupBy === "month"
        ? d.toLocaleString("en-GB", { month: "short" })
        : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    };
    setLoading(true);
    Promise.allSettled([
      can?.reports
        ? fetchReports({
            summary: `${env.api.reportSummary}?start=${start}&end=${end}`,
            breakdown: `${env.api.reportBookingsBreakdown}?start=${start}&end=${end}&group_by=${groupBy}`,
            combined: `${env.api.reportBookingsCombined}?start=${start}&end=${end}&group_by=${groupBy}`,
          })
        : Promise.resolve(null),
      can?.bookings ? instance.get<ActivityProps[]>(env.api.dashboardactivities) : Promise.resolve(null),
      showMessages ? instance.get<MessageProps[]>(env.api.dashboardmessages) : Promise.resolve(null),
    ]).then(([reports, acts, msgs]) => {
      if (!live) return;
      if (reports.status === "fulfilled" && reports.value) {
        setSummary(reports.value.summary as unknown as HomeSummary);
        setTrend(
          (reports.value.bookingBreakdown as unknown as Array<Record<string, number | string>>).map((row) => {
            const flight = Number(row.flight_revenue || 0);
            const hotel = Number(row.stay_revenue || 0);
            const car = Number(row.transfer_revenue || 0);
            return { day: label(String(row.label)), flight, hotel, car, total_amount: flight + hotel + car };
          })
        );
      }
      if (acts.status === "fulfilled" && acts.value) setActivity(acts.value.data);
      if (msgs.status === "fulfilled" && msgs.value) setMessages(msgs.value.data);
      setLoading(false);
    });
    return () => {
      live = false;
    };
  }, [accessToken, access, can?.reports, can?.bookings, showMessages, selectedOption]);

  if (access && !can?.reports && !can?.bookings && !showMessages) {
    return (
      <div className="py-4 px-3">
        <div className="bg-white rounded-2xl p-6 max-w-xl space-y-2">
          <h1 className="text-lg font-semibold text-[#181818]">Welcome</h1>
          <p className="text-[14px] text-[#4E4F52]">
            The menu on the left shows the parts of the dashboard your role opens. Figures, recent bookings and support
            messages appear here for roles with Reports &amp; Analytics, Bookings, or Chat / Support &amp; Tickets.
          </p>
        </div>
      </div>
    );
  }

  const DashboardSkeletonLoader = () => {
    return (
      <div className="space-y-10 py-4 lg:py-0">
        {/* Statistics Section */}
        <div className="flex justify-between items-start flex-col-reverse lg:flex-row gap-y-4 lg:gap-0 px-3">
          <div className="space-y-6">
            {/* Time Filter Dropdown Skeleton */}
            <div className="w-32 h-8 bg-gray-300 rounded-md animate-pulse"></div>

            {/* Stat Cards Skeleton */}
            <div className="grid grid-cols-3 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((_, index) => (
                <div
                  key={index}
                  className="lg:p-[20px] lg:rounded-[20px] lg:space-y-[12px] lg:w-[168px] bg-gray-300 animate-pulse h-12 w-12"
                ></div>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <div className="w-32 h-6 bg-gray-300 rounded-md animate-pulse"></div>
            <div className="w-48 h-8 bg-gray-300 rounded-md animate-pulse"></div>
          </div>
        </div>

        {/* DataGrid Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left Section (Charts and Activities) */}
          <div className="lg:col-span-2 space-y-10">
            <div className="grid grid-rows-2 gap-6 h-[45rem]">
              {/* Chart Skeleton */}
              <div className="bg-gray-300 rounded-2xl animate-pulse h-full"></div>

              {/* Activity Skeleton */}
              <div className="bg-gray-300 rounded-2xl animate-pulse h-full"></div>
            </div>
          </div>

          {/* Right Section (Messages) */}
          <div className="lg:col-span-1">
            <div className="bg-gray-300 rounded-2xl animate-pulse h-full"></div>
          </div>
        </div>
      </div>
    );
  };


  return (
    <div className="space-y-10 py-4 lg:py-0">
      {loading || !access ? (
        <DashboardSkeletonLoader />
      ) : (
        <>
          {can?.reports && (
            <Statistics summary={summary} selectedOption={selectedOption} setSelectedOption={setSelectedOption} />
          )}
          <DataGrid
            activity={activity}
            loading={loading}
            messages={messages}
            weeklyData={trend}
            showChart={Boolean(can?.reports)}
            showActivity={Boolean(can?.bookings)}
            showMessages={showMessages}
          />
        </>
      )}
    </div>
  );
};

export const StatCard = ({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: string;
}) => {
  return (
    <>
      <div className="lg:p-[20px] hidden lg:block lg:rounded-[20px] lg:space-y-[12px] lg:w-[168px] cursor-pointer bg-[#023E8A]">
        <div
          className={
            "w-10 h-10 rounded-[8px] flex justify-center items-center bg-[#fff] "
          }
        >
          <img src={icon} alt="Icon" className="" />{" "}
        </div>
        <div className="space-y-2">
          <h1 className="font-[600] text-[28px] leading-[100%] text-[#fff]">
            {value}
          </h1>
          <p className="font-[500] text-[16px] leading-[100%] text-[#fff]">
            {title}
          </p>
        </div>
      </div>

      <div className=" space-x-2 lg:hidden flex items-center ">
        <div className="w-10 h-10 rounded-full flex justify-center items-center bg-[#D5EBDF]">
          <img src={icon} alt="Icon" className="" />{" "}
        </div>
        <div className="space-y-2">
          <h1 className="font-[600] text-[14px] lg:text-[28px]  leading-[100%] text-[#181818]">
            {value}
          </h1>
          <p className="font-[500] text-[12px] lg:text-[16px]  leading-[100%] text-[#555]">
            {title}
          </p>
        </div>
      </div>
    </>
  );
};

const DataGrid = ({
  activity,
  loading,
  messages,
  weeklyData,
  showChart,
  showActivity,
  showMessages,
}: {
  activity: ActivityProps[];
  loading: boolean;
  messages: MessageProps[];
  weeklyData: WeeklyDataPoint[];
  showChart: boolean;
  showActivity: boolean;
  showMessages: boolean;
}) => {
  const left = [showChart && <Chart key="chart" weeklyData={weeklyData} />, showActivity && <Activity key="activity" activity={activity} loading={loading} />].filter(Boolean);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {left.length > 0 && (
        <div className={`${showMessages ? "lg:col-span-2" : "lg:col-span-3"} space-y-10`}>
          <div className={`grid ${left.length === 2 ? "grid-rows-2 h-[45rem]" : "h-[24rem]"} gap-6`}>{left}</div>
        </div>
      )}
      {showMessages && (
        <div className={left.length > 0 ? "lg:col-span-1" : "lg:col-span-3"}>
          <Chat messages={messages} loading={loading} />
        </div>
      )}
    </div>
  );
};

// TimeFilterDropdown.tsx
export const TimeFilterDropdown = ({
  selectedOption,
  setSelectedOption,
}: {
  selectedOption: string;
  setSelectedOption: (value: string) => void;
}) => {
  const options = ["This Week", "This Month", "This Year"];
  return (
    <div className="relative">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <div className="flex items-center space-x-2 cursor-pointer px-3 py-2">
            <p className="text-sm lg:text-base font-semibold text-[#181818]">
              {selectedOption}
            </p>
            <ChevronDown />
          </div>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className="w-full mt-2 border rounded-lg bg-white shadow-lg space-y-2"
          align="start"
        >
          {options.map((option) => (
            <DropdownMenuItem
              key={option}
              onClick={() => setSelectedOption(option)}
              className={`px-3 py-2 space-y-2 cursor-pointer ${
                selectedOption === option
                  ? "font-bold text-white bg-gray-400"
                  : "text-gray-700"
              }`}
            >
              {option}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export default page;

export type ActivityProps = {
  booking_reference: string;
  user_full_name: string;
  profile_picture: string | null;
  booking_type: string; // Flight, Hotel or Transfer
  product: string;
  amount: string | number;
  currency: string;
  date: string; // when it was paid
  status: string; // Paid or Cancelled
  link: string;
};

/** Report & Analytics summary for the chosen period (amounts in naira). */
export type HomeSummary = {
  total_users: number;
  total_customers?: number;
  total_bookings: number;
  total_revenue?: number;
  total_earned?: number;
  booking_growth_percentage?: number;
  revenue_growth_percentage?: number;
};

export type MessageProps = {
  content: string;
  created_at: string;
  id: string;
  link: string;
  sender: {
    id: number;
    name: string;
    email: string;
  } | null;
  title: string;
  type: string;
};

export type WeeklyDataPoint = {
  day: string;
  flight: number;
  hotel: number;
  car: number;
  total_amount: number;
};
