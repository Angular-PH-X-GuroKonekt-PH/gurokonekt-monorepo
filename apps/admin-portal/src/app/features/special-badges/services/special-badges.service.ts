import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, of, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { buildApiUrl } from '../../../shared/utils/api.util';
import { API_CONFIG } from '../../../core/config/api.config';
import { ApiResponse } from '../../../shared/interfaces/api-response.interface';
import { AwardableUser, NamedUser } from '../interfaces/awardable-user.interface';
import { AwardedSpecialBadge, SpecialBadge } from '../interfaces/special-badge.interface';
import { toAwardableUsers } from '../utils/awardable-users.util';
import { readErrorMessage } from '../utils/read-error-message.util';
import { MenteeManagementService } from '../../mentee-management/services/mentee-management.service';
import { MentorManagementService } from '../../mentor-management/services/mentor-management.service';

@Injectable({ providedIn: 'root' })
export class SpecialBadgesService {
  private readonly http = inject(HttpClient);
  private readonly mentors = inject(MentorManagementService);
  private readonly mentees = inject(MenteeManagementService);

  listSpecial(): Observable<SpecialBadge[]> {
    return this.http
      .get<ApiResponse<SpecialBadge[]>>(buildApiUrl(API_CONFIG.endpoints.admin.badges), {
        params: { category: 'SPECIAL' },
      })
      .pipe(
        map((response) => unwrap(response, 'Special badges could not be loaded.')),
        catchError((error) => fail(error, 'Special badges could not be loaded.')),
      );
  }

  searchUsers(term: string): Observable<AwardableUser[]> {
    const params = { search: term, page: 1, limit: 8 };
    const names = (rows: NamedUser[] | undefined) => rows ?? [];
    return forkJoin({
      mentors: this.mentors.getMentors(params).pipe(
        map((response) => names(response.data?.data)),
        catchError(() => of<NamedUser[]>([])),
      ),
      mentees: this.mentees.getMentees(params).pipe(
        map((response) => names(response.data?.data)),
        catchError(() => of<NamedUser[]>([])),
      ),
    }).pipe(map(({ mentors, mentees }) => toAwardableUsers(mentors, mentees)));
  }

  award(badgeId: string, userId: string): Observable<AwardedSpecialBadge> {
    return this.http
      .post<ApiResponse<AwardedSpecialBadge>>(
        buildApiUrl(API_CONFIG.endpoints.admin.awardBadge(badgeId)),
        { userId },
      )
      .pipe(
        map((response) => unwrap(response, 'The badge could not be awarded.')),
        catchError((error) => fail(error, 'The badge could not be awarded.')),
      );
  }
}

function unwrap<T>(response: ApiResponse<T>, fallback: string): T {
  if (response.status !== 'success' || response.data == null) {
    throw { message: response.message || fallback, statusCode: response.statusCode || 500 };
  }
  return response.data;
}

function fail(error: unknown, fallback: string): Observable<never> {
  return throwError(() => ({
    message: readErrorMessage(error, fallback),
    statusCode: statusCodeOf(error),
  }));
}

function statusCodeOf(error: unknown): number {
  if (error && typeof error === 'object' && 'status' in error && typeof error.status === 'number') {
    return error.status || 500;
  }
  if (error && typeof error === 'object' && 'statusCode' in error && typeof error.statusCode === 'number') {
    return error.statusCode || 500;
  }
  return 500;
}
