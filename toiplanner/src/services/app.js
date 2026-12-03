import { auth, db, isDemo } from './backend.js';
import { projectService } from './projects.js';
import { bookingService } from './bookings.js';
import { profileService } from './profile.js';
import { seedDemo } from './seed.js';

export { auth, isDemo };
export const projects = projectService(db);
export const bookings = bookingService(db, projects);
export const profiles = profileService(db);
export const loadDemo = () => seedDemo({ db, auth, projects, bookings });
