import { describe, it, expect } from 'vitest';
import * as UI from './index';

describe('@verdict/ui component exports and contracts', () => {
  it('exports all core chat and page components', () => {
    expect(UI.ChatInputPill).toBeDefined();
    expect(UI.UserMessageBubble).toBeDefined();
    expect(UI.AssistantMessage).toBeDefined();
    expect(UI.ChatSidebar).toBeDefined();
    expect(UI.BoardCard).toBeDefined();
    expect(UI.VerdictBadge).toBeDefined();
    expect(UI.VerdictCard).toBeDefined();
    expect(UI.RequirementChipsBar).toBeDefined();
    expect(UI.StatusStream).toBeDefined();
    expect(UI.InferenceBadge).toBeDefined();
    expect(UI.VerdictLogo).toBeDefined();
  });

  it('provides functional React components', () => {
    expect(typeof UI.ChatInputPill).toBe('function');
    expect(typeof UI.UserMessageBubble).toBe('function');
    expect(typeof UI.AssistantMessage).toBe('function');
    expect(typeof UI.ChatSidebar).toBe('function');
    expect(typeof UI.BoardCard).toBe('function');
    expect(typeof UI.VerdictBadge).toBe('function');
    expect(typeof UI.VerdictCard).toBe('function');
    expect(typeof UI.RequirementChipsBar).toBe('function');
    expect(typeof UI.StatusStream).toBe('function');
    expect(typeof UI.InferenceBadge).toBe('function');
    expect(typeof UI.VerdictLogo).toBe('function');
  });

  it('exports VERDICT_STEPS with 4 sequential verification pipeline stages', () => {
    expect(UI.VERDICT_STEPS).toBeDefined();
    expect(UI.VERDICT_STEPS).toHaveLength(4);
    expect(UI.VERDICT_STEPS[0]).toContain('Understanding your request');
  });
});
