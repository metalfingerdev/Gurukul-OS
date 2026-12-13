/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin_mutations from "../admin/mutations.js";
import type * as admin_queries from "../admin/queries.js";
import type * as announcements_mutations from "../announcements/mutations.js";
import type * as announcements_queries from "../announcements/queries.js";
import type * as answerBank_queries from "../answerBank/queries.js";
import type * as assignments_mutations from "../assignments/mutations.js";
import type * as assignments_queries from "../assignments/queries.js";
import type * as attempts_mutations from "../attempts/mutations.js";
import type * as attempts_queries from "../attempts/queries.js";
import type * as attendance_mutations from "../attendance/mutations.js";
import type * as attendance_queries from "../attendance/queries.js";
import type * as audit_queries from "../audit/queries.js";
import type * as auth from "../auth.js";
import type * as batches_mutations from "../batches/mutations.js";
import type * as batches_queries from "../batches/queries.js";
import type * as briefs_queries from "../briefs/queries.js";
import type * as consents_mutations from "../consents/mutations.js";
import type * as consents_queries from "../consents/queries.js";
import type * as content_mutations from "../content/mutations.js";
import type * as content_queries from "../content/queries.js";
import type * as crons from "../crons.js";
import type * as deviceAuthorization from "../deviceAuthorization.js";
import type * as doubts_mutations from "../doubts/mutations.js";
import type * as doubts_queries from "../doubts/queries.js";
import type * as email from "../email.js";
import type * as enrolment_mutations from "../enrolment/mutations.js";
import type * as enrolment_queries from "../enrolment/queries.js";
import type * as fees_mutations from "../fees/mutations.js";
import type * as fees_queries from "../fees/queries.js";
import type * as grades_queries from "../grades/queries.js";
import type * as guardians_mutations from "../guardians/mutations.js";
import type * as guardians_queries from "../guardians/queries.js";
import type * as homework_mutations from "../homework/mutations.js";
import type * as homework_queries from "../homework/queries.js";
import type * as http from "../http.js";
import type * as institutes_mutations from "../institutes/mutations.js";
import type * as institutes_queries from "../institutes/queries.js";
import type * as invites_mutations from "../invites/mutations.js";
import type * as invites_queries from "../invites/queries.js";
import type * as members_mutations from "../members/mutations.js";
import type * as members_queries from "../members/queries.js";
import type * as messages_mutations from "../messages/mutations.js";
import type * as messages_queries from "../messages/queries.js";
import type * as metrics_queries from "../metrics/queries.js";
import type * as migrations from "../migrations.js";
import type * as model_access from "../model/access.js";
import type * as model_admin_index from "../model/admin/index.js";
import type * as model_admin_roles from "../model/admin/roles.js";
import type * as model_attempts from "../model/attempts.js";
import type * as model_audit from "../model/audit.js";
import type * as model_batches from "../model/batches.js";
import type * as model_compliance_index from "../model/compliance/index.js";
import type * as model_compliance_notices from "../model/compliance/notices.js";
import type * as model_consent from "../model/consent.js";
import type * as model_doubts from "../model/doubts.js";
import type * as model_emails_rateLimits from "../model/emails/rateLimits.js";
import type * as model_emails_templates_baseEmail from "../model/emails/templates/baseEmail.js";
import type * as model_emails_templates_emailTemplates from "../model/emails/templates/emailTemplates.js";
import type * as model_emails_validateEmail from "../model/emails/validateEmail.js";
import type * as model_fees from "../model/fees.js";
import type * as model_grading from "../model/grading.js";
import type * as model_labels from "../model/labels.js";
import type * as model_marking from "../model/marking.js";
import type * as model_mastery from "../model/mastery.js";
import type * as model_messaging from "../model/messaging.js";
import type * as model_organizations_index from "../model/organizations/index.js";
import type * as model_people from "../model/people.js";
import type * as model_photos from "../model/photos.js";
import type * as model_questions from "../model/questions.js";
import type * as model_report from "../model/report.js";
import type * as model_schedule from "../model/schedule.js";
import type * as model_signals from "../model/signals.js";
import type * as model_stream from "../model/stream.js";
import type * as model_syllabus from "../model/syllabus.js";
import type * as model_time from "../model/time.js";
import type * as model_tokens from "../model/tokens.js";
import type * as model_validators from "../model/validators.js";
import type * as notifications_mutations from "../notifications/mutations.js";
import type * as notifications_queries from "../notifications/queries.js";
import type * as office_files from "../office/files.js";
import type * as organizations_invitations_queries from "../organizations/invitations/queries.js";
import type * as organizations_members_mutations from "../organizations/members/mutations.js";
import type * as organizations_mutations from "../organizations/mutations.js";
import type * as organizations_queries from "../organizations/queries.js";
import type * as otp_channels_console from "../otp/channels/console.js";
import type * as otp_channels_fast2sms from "../otp/channels/fast2sms.js";
import type * as otp_channels_index from "../otp/channels/index.js";
import type * as otp_channels_textbee from "../otp/channels/textbee.js";
import type * as otp_channels_whatsapp from "../otp/channels/whatsapp.js";
import type * as otp_config from "../otp/config.js";
import type * as otp_deliveries from "../otp/deliveries.js";
import type * as otp_phone from "../otp/phone.js";
import type * as otp_rateLimits from "../otp/rateLimits.js";
import type * as otp_send from "../otp/send.js";
import type * as otp_truecaller from "../otp/truecaller.js";
import type * as otp_types from "../otp/types.js";
import type * as photos_mutations from "../photos/mutations.js";
import type * as privacy_internal from "../privacy/internal.js";
import type * as privacy_mutations from "../privacy/mutations.js";
import type * as privacy_queries from "../privacy/queries.js";
import type * as profiles_mutations from "../profiles/mutations.js";
import type * as profiles_queries from "../profiles/queries.js";
import type * as questions_mutations from "../questions/mutations.js";
import type * as questions_queries from "../questions/queries.js";
import type * as reports_mutations from "../reports/mutations.js";
import type * as reports_queries from "../reports/queries.js";
import type * as schedule_internal from "../schedule/internal.js";
import type * as schedule_mutations from "../schedule/mutations.js";
import type * as schedule_queries from "../schedule/queries.js";
import type * as signals_queries from "../signals/queries.js";
import type * as storage from "../storage.js";
import type * as stream_mutations from "../stream/mutations.js";
import type * as stream_queries from "../stream/queries.js";
import type * as tests_mutations from "../tests/mutations.js";
import type * as tests_queries from "../tests/queries.js";
import type * as topics_mutations from "../topics/mutations.js";
import type * as topics_queries from "../topics/queries.js";
import type * as url from "../url.js";
import type * as users_actions from "../users/actions.js";
import type * as users_mutations from "../users/mutations.js";
import type * as users_queries from "../users/queries.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "admin/mutations": typeof admin_mutations;
  "admin/queries": typeof admin_queries;
  "announcements/mutations": typeof announcements_mutations;
  "announcements/queries": typeof announcements_queries;
  "answerBank/queries": typeof answerBank_queries;
  "assignments/mutations": typeof assignments_mutations;
  "assignments/queries": typeof assignments_queries;
  "attempts/mutations": typeof attempts_mutations;
  "attempts/queries": typeof attempts_queries;
  "attendance/mutations": typeof attendance_mutations;
  "attendance/queries": typeof attendance_queries;
  "audit/queries": typeof audit_queries;
  auth: typeof auth;
  "batches/mutations": typeof batches_mutations;
  "batches/queries": typeof batches_queries;
  "briefs/queries": typeof briefs_queries;
  "consents/mutations": typeof consents_mutations;
  "consents/queries": typeof consents_queries;
  "content/mutations": typeof content_mutations;
  "content/queries": typeof content_queries;
  crons: typeof crons;
  deviceAuthorization: typeof deviceAuthorization;
  "doubts/mutations": typeof doubts_mutations;
  "doubts/queries": typeof doubts_queries;
  email: typeof email;
  "enrolment/mutations": typeof enrolment_mutations;
  "enrolment/queries": typeof enrolment_queries;
  "fees/mutations": typeof fees_mutations;
  "fees/queries": typeof fees_queries;
  "grades/queries": typeof grades_queries;
  "guardians/mutations": typeof guardians_mutations;
  "guardians/queries": typeof guardians_queries;
  "homework/mutations": typeof homework_mutations;
  "homework/queries": typeof homework_queries;
  http: typeof http;
  "institutes/mutations": typeof institutes_mutations;
  "institutes/queries": typeof institutes_queries;
  "invites/mutations": typeof invites_mutations;
  "invites/queries": typeof invites_queries;
  "members/mutations": typeof members_mutations;
  "members/queries": typeof members_queries;
  "messages/mutations": typeof messages_mutations;
  "messages/queries": typeof messages_queries;
  "metrics/queries": typeof metrics_queries;
  migrations: typeof migrations;
  "model/access": typeof model_access;
  "model/admin/index": typeof model_admin_index;
  "model/admin/roles": typeof model_admin_roles;
  "model/attempts": typeof model_attempts;
  "model/audit": typeof model_audit;
  "model/batches": typeof model_batches;
  "model/compliance/index": typeof model_compliance_index;
  "model/compliance/notices": typeof model_compliance_notices;
  "model/consent": typeof model_consent;
  "model/doubts": typeof model_doubts;
  "model/emails/rateLimits": typeof model_emails_rateLimits;
  "model/emails/templates/baseEmail": typeof model_emails_templates_baseEmail;
  "model/emails/templates/emailTemplates": typeof model_emails_templates_emailTemplates;
  "model/emails/validateEmail": typeof model_emails_validateEmail;
  "model/fees": typeof model_fees;
  "model/grading": typeof model_grading;
  "model/labels": typeof model_labels;
  "model/marking": typeof model_marking;
  "model/mastery": typeof model_mastery;
  "model/messaging": typeof model_messaging;
  "model/organizations/index": typeof model_organizations_index;
  "model/people": typeof model_people;
  "model/photos": typeof model_photos;
  "model/questions": typeof model_questions;
  "model/report": typeof model_report;
  "model/schedule": typeof model_schedule;
  "model/signals": typeof model_signals;
  "model/stream": typeof model_stream;
  "model/syllabus": typeof model_syllabus;
  "model/time": typeof model_time;
  "model/tokens": typeof model_tokens;
  "model/validators": typeof model_validators;
  "notifications/mutations": typeof notifications_mutations;
  "notifications/queries": typeof notifications_queries;
  "office/files": typeof office_files;
  "organizations/invitations/queries": typeof organizations_invitations_queries;
  "organizations/members/mutations": typeof organizations_members_mutations;
  "organizations/mutations": typeof organizations_mutations;
  "organizations/queries": typeof organizations_queries;
  "otp/channels/console": typeof otp_channels_console;
  "otp/channels/fast2sms": typeof otp_channels_fast2sms;
  "otp/channels/index": typeof otp_channels_index;
  "otp/channels/textbee": typeof otp_channels_textbee;
  "otp/channels/whatsapp": typeof otp_channels_whatsapp;
  "otp/config": typeof otp_config;
  "otp/deliveries": typeof otp_deliveries;
  "otp/phone": typeof otp_phone;
  "otp/rateLimits": typeof otp_rateLimits;
  "otp/send": typeof otp_send;
  "otp/truecaller": typeof otp_truecaller;
  "otp/types": typeof otp_types;
  "photos/mutations": typeof photos_mutations;
  "privacy/internal": typeof privacy_internal;
  "privacy/mutations": typeof privacy_mutations;
  "privacy/queries": typeof privacy_queries;
  "profiles/mutations": typeof profiles_mutations;
  "profiles/queries": typeof profiles_queries;
  "questions/mutations": typeof questions_mutations;
  "questions/queries": typeof questions_queries;
  "reports/mutations": typeof reports_mutations;
  "reports/queries": typeof reports_queries;
  "schedule/internal": typeof schedule_internal;
  "schedule/mutations": typeof schedule_mutations;
  "schedule/queries": typeof schedule_queries;
  "signals/queries": typeof signals_queries;
  storage: typeof storage;
  "stream/mutations": typeof stream_mutations;
  "stream/queries": typeof stream_queries;
  "tests/mutations": typeof tests_mutations;
  "tests/queries": typeof tests_queries;
  "topics/mutations": typeof topics_mutations;
  "topics/queries": typeof topics_queries;
  url: typeof url;
  "users/actions": typeof users_actions;
  "users/mutations": typeof users_mutations;
  "users/queries": typeof users_queries;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  resend: import("@convex-dev/resend/_generated/component.js").ComponentApi<"resend">;
  betterAuth: import("../betterAuth/_generated/component.js").ComponentApi<"betterAuth">;
  migrations: import("@convex-dev/migrations/_generated/component.js").ComponentApi<"migrations">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
