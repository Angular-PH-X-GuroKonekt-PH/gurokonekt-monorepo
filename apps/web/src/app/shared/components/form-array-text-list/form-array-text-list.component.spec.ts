import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormArray, FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  createFormArrayTextControl,
  FormArrayTextListComponent,
} from './form-array-text-list.component';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, FormArrayTextListComponent],
  template: `
    <app-form-array-text-list
      [formArray]="areas"
      listId="area-of-expertise"
      label="Areas of Expertise"
      description="What can you mentor others in?"
      itemSingularLabel="area"
      [maxItems]="10"
      [suggestions]="suggestions"
      placeholder="e.g., Web Development"
    />
  `,
})
class HostComponent {
  private readonly fb = new FormBuilder();
  readonly suggestions = ['Frontend Development', 'Communications', 'Cloud Architecture'];
  readonly areas: FormArray = this.fb.array([
    createFormArrayTextControl(this.fb),
  ]);
}

describe('FormArrayTextListComponent combined expertise field', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  function input(): HTMLTextAreaElement {
    return fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
  }

  it('keeps several areas in one comma-separated field', () => {
    const field = input();
    field.value = 'Frontend Development, Communications, Basic Programming';
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(field.value).toBe('Frontend Development, Communications, Basic Programming');
    expect(fixture.componentInstance.areas.value).toEqual([
      'Frontend Development',
      'Communications',
      'Basic Programming',
    ]);
    expect(fixture.nativeElement.textContent).not.toContain('Add Expertise');
    expect(fixture.nativeElement.textContent).toContain(
      'Press Enter to add an area, or choose from the options below.'
    );
  });

  it('adds a suggestion into the same field', () => {
    const suggestion = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>
    ).find((button) => button.textContent?.includes('Cloud Architecture'));
    suggestion?.click();
    fixture.detectChanges();

    expect(input().value).toBe('Cloud Architecture');
    expect(fixture.componentInstance.areas.value).toEqual(['Cloud Architecture']);
  });

  it('replaces the area being typed when a suggestion is chosen', () => {
    const field = input();
    field.value = 'Frontend Development, Cl';
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('focus'));
    fixture.detectChanges();

    const suggestion = Array.from(
      fixture.nativeElement.querySelectorAll('[role="option"] button') as NodeListOf<HTMLButtonElement>
    ).find((button) => button.textContent?.includes('Cloud Architecture'));
    suggestion?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    fixture.detectChanges();

    expect(fixture.componentInstance.areas.value).toEqual([
      'Frontend Development',
      'Cloud Architecture',
    ]);
  });
});

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, FormArrayTextListComponent],
  template: `
    <app-form-array-text-list
      [formArray]="skills"
      listId="additional-skill"
      label="Additional Skills"
      description="Add specific skills you can mentor"
      itemSingularLabel="skill"
      [maxItems]="8"
      [required]="false"
      placeholder="E.g., CV review"
    />
  `,
})
class SkillsHostComponent {
  private readonly fb = new FormBuilder();
  readonly skills: FormArray = this.fb.array([
    createFormArrayTextControl(this.fb, 2, false),
  ]);
}

describe('FormArrayTextListComponent additional skills field', () => {
  let fixture: ComponentFixture<SkillsHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SkillsHostComponent] }).compileComponents();
    fixture = TestBed.createComponent(SkillsHostComponent);
    fixture.detectChanges();
  });

  it('uses the same comma-separated field as expertise', () => {
    const field = fixture.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    field.value = 'Web, Edit';
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(field.value).toBe('Web, Edit');
    expect(fixture.componentInstance.skills.value).toEqual(['Web', 'Edit']);
    expect(fixture.nativeElement.textContent).toContain('Press Enter to add a skill.');
    expect(fixture.nativeElement.textContent).not.toContain('Add Skill');
  });
});
