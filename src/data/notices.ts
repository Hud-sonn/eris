export type NoticeCategory =
	| 'Meeting'
	| 'Election'
	| 'Welfare'
	| 'Administrative'
	| 'Announcement';

export interface Notice {
	id: string;
	date: string;
	title: string;
	category: NoticeCategory;
	summary: string;
}

export const notices: Notice[] = [
	{
		id: 'NTC-2026-014',
		date: '2026-12-18',
		title: 'Executive Council meeting held',
		category: 'Meeting',
		summary:
			'The Executive Council met at the Student Union Building. Attendance was taken digitally and minutes are being prepared by the Secretariat.',
	},
	{
		id: 'NTC-2026-013',
		date: '2026-12-10',
		title: 'Association tenure reminders dispatched',
		category: 'Election',
		summary:
			'Associations whose executive tenure expires this session have been notified. Electoral committees should submit their formation reports to the Secretariat.',
	},
	{
		id: 'NTC-2026-012',
		date: '2026-12-03',
		title: 'Welfare complaints channel now open',
		category: 'Welfare',
		summary:
			'Students can submit welfare concerns through the Student Voice page. Each submission receives a tracking reference.',
	},
	{
		id: 'NTC-2026-011',
		date: '2026-11-26',
		title: 'Correspondence register digitised',
		category: 'Administrative',
		summary:
			'All incoming and outgoing official correspondence is now logged with reference numbers in the Secretariat register.',
	},
	{
		id: 'NTC-2026-010',
		date: '2026-11-21',
		title: 'Open Secretariat Day',
		category: 'Announcement',
		summary:
			'Students are invited to the Secretariat to submit petitions, recommendations and complaints in person. See the Contact page for details.',
	},
];
