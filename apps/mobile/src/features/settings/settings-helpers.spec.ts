import {
  LINKEDIN_PATTERN,
  PHONE_PATTERN,
  initials,
  isPasskeySynced,
  menteeEditFields,
  mentorEditFields,
  roleLabel,
  statusLabel,
} from './settings.helpers';

describe('settings helpers', () => {
  it('labels roles like the web overview', () => {
    expect(roleLabel('MENTOR')).toBe('Mentor');
    expect(roleLabel('mentee')).toBe('Mentee');
    expect(roleLabel('admin')).toBe('Admin');
    expect(roleLabel(undefined)).toBe('Mentee');
  });

  it('labels statuses like the web overview', () => {
    expect(statusLabel(undefined)).toBe('Active');
    expect(statusLabel('approved')).toBe('Active');
    expect(statusLabel('inactive')).toBe('Inactive');
    expect(statusLabel('rejected')).toBe('Rejected');
    expect(statusLabel('pending')).toBe('Pending');
  });

  it('builds initials', () => {
    expect(initials('Juan dela Cruz')).toBe('JD');
    expect(initials('  ')).toBe('?');
  });

  it('treats backed-up or multi-device passkeys as synced', () => {
    expect(isPasskeySynced({ backedUp: false, deviceType: 'multiDevice' })).toBe(true);
    expect(isPasskeySynced({ backedUp: true, deviceType: 'singleDevice' })).toBe(true);
    expect(isPasskeySynced({ backedUp: false, deviceType: 'singleDevice' })).toBe(false);
  });

  it('checks phone and LinkedIn like the web form', () => {
    expect(PHONE_PATTERN.test('+639171234567')).toBe(true);
    expect(PHONE_PATTERN.test('12345')).toBe(false);
    expect(LINKEDIN_PATTERN.test('https://www.linkedin.com/in/jane-doe/')).toBe(true);
    expect(LINKEDIN_PATTERN.test('http://linkedin.com/in/jane')).toBe(false);
  });

  const common = { bio: ' Hello ', phoneNumber: '+639171234567', country: 'PH', timezone: 'Asia/Manila', language: '' };

  it('encodes the mentee edit like the web', () => {
    const fields = menteeEditFields('u1', {
      ...common,
      learningGoals: ['Learn TS', ' '],
      areasOfInterest: [],
      preferredSessionType: ['online'],
    });
    expect(fields).toEqual([
      ['bio', 'Hello'],
      ['phoneNumber', '+639171234567'],
      ['country', 'PH'],
      ['timezone', 'Asia/Manila'],
      ['learningGoals[]', 'Learn TS'],
      ['preferredSessionType[]', 'online'],
      ['updatedById', 'u1'],
    ]);
  });

  it('encodes the mentor edit like the web, always sending LinkedIn and never availability', () => {
    const fields = mentorEditFields('u2', {
      ...common,
      yearsOfExperience: 5,
      linkedInUrl: '',
      areasOfExpertise: ['Cloud'],
      skills: [''],
    });
    expect(fields).toContainEqual(['yearsOfExperience', '5']);
    expect(fields).toContainEqual(['linkedInUrl', '']);
    expect(fields).toContainEqual(['areasOfExpertise[]', 'Cloud']);
    expect(fields.some(([key]) => key === 'skills[]' || key === 'availability')).toBe(false);
    expect(fields[fields.length - 1]).toEqual(['updatedById', 'u2']);
  });
});
