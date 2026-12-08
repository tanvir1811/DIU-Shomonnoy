// Bridge file: other files keep importing from "./user/UserPage".
// The real code lives in the UserComponents folder, so one component can be edited without touching the rest.
import "../community.css";

export { SignupPage } from "./UserComponents/SignupPage";
export { LoginPage } from "./UserComponents/LoginPage";
export { ProfilePage } from "./UserComponents/ProfilePage";
export { DashboardPage } from "./UserComponents/DashboardPage";