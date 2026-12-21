export interface AwardableUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'mentor' | 'mentee';
}

export interface NamedUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}
