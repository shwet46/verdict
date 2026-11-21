import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';

describe('Firestore Security Rules Invariants', () => {
  const rulesPath = path.resolve(__dirname, '../../../../firestore.rules');
  const rulesContent = fs.readFileSync(rulesPath, 'utf-8');

  it('rules file exists and specifies rules_version 2', () => {
    expect(rulesContent).toContain("rules_version = '2'");
    expect(rulesContent).toContain('service cloud.firestore');
  });

  it('restricts users/{uid} to request.auth.uid == uid', () => {
    expect(rulesContent).toMatch(
      /match \/users\/\{uid\}[\s\S]*allow read, write:\s*if request\.auth != null && request\.auth\.uid == uid/
    );
  });

  it('restricts user subcollections recursively to request.auth.uid == uid', () => {
    expect(rulesContent).toMatch(
      /match \/\{subcollection=\*\*\}[\s\S]*allow read, write:\s*if request\.auth != null && request\.auth\.uid == uid/
    );
  });

  it('allows public read on trending while strictly prohibiting client writes', () => {
    expect(rulesContent).toMatch(/match \/trending\/\{weekId\}[\s\S]*allow read:\s*if true/);
    expect(rulesContent).toMatch(/match \/trending\/\{weekId\}[\s\S]*allow write:\s*if false/);
  });

  it('protects reviewCache from client writes while permitting authenticated reads', () => {
    expect(rulesContent).toMatch(
      /match \/reviewCache\/\{docId\}[\s\S]*allow read:\s*if request\.auth != null/
    );
    expect(rulesContent).toMatch(/match \/reviewCache\/\{docId\}[\s\S]*allow write:\s*if false/);
  });
});
