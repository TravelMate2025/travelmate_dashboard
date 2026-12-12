/** When an admin was last active on the dashboard (any tab), for the
 *  30-minute auto sign-out. Kept in localStorage so it survives sleep, a
 *  background tab or a reload, and is shared by all dashboard tabs. */
const KEY = "tm-dashboard-last-active";

export const markActive = () => {
  try {
    window.localStorage.setItem(KEY, String(Date.now()));
  } catch {
    // private mode: the in-page timers still apply
  }
};

export const lastActive = (): number | null => {
  try {
    const value = Number(window.localStorage.getItem(KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
};

export const forgetActive = () => {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // nothing to forget
  }
};
