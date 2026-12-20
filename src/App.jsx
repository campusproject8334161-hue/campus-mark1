import { Routes, Route } from 'react-router-dom';import PublicLayout from './layouts/PublicLayout';import StudentLayout from './layouts/StudentLayout';
import Home from './pages/public/Home';import InfoPage from './pages/public/InfoPage';import Login from './pages/student/Login';import Dashboard from './pages/student/Dashboard';import * as S from './pages/student/Pages';
const pub=['about','departments','academics','faculty','events','infrastructure','admissions','achievements','alumni','research','contact'];
export default function App(){return <Routes>
<Route element={<PublicLayout/>}><Route index element={<Home/>}/>{pub.map(p=><Route key={p} path={p} element={<InfoPage/>}/>)}</Route>
<Route path="/student/login" element={<Login/>}/>
<Route path="/student" element={<StudentLayout/>}><Route index element={<Dashboard/>}/><Route path="profile" element={<S.Profile/>}/><Route path="attendance" element={<S.Attendance/>}/><Route path="syllabus" element={<S.Syllabus/>}/><Route path="timetable" element={<S.Timetable/>}/><Route path="results" element={<S.Results/>}/><Route path="hall-ticket" element={<S.HallTicket/>}/><Route path="services" element={<S.Services/>}/><Route path="notifications" element={<S.Notifications/>}/></Route>
<Route path="*" element={<div className="p-10 text-center">Page not found. <a className="text-brand underline" href="/">Go home</a></div>}/></Routes>}
