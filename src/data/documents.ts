export type DocumentType =
	| 'Constitution'
	| 'Resolution'
	| 'Correspondence'
	| 'Handover'
	| 'Registration';

export interface ArchiveDocument {
	title: string;
	type: DocumentType;
	reference: string;
	date: string;
	href: string;
}

export const documents: ArchiveDocument[] = [
	{
		title: 'SUG Constitution (consolidated)',
		type: 'Constitution',
		reference: 'DOC-CST-001',
		date: '2026-10-01',
		href: '#',
	},
	{
		title: 'Executive Council resolution on association elections',
		type: 'Resolution',
		reference: 'DOC-RES-2026-021',
		date: '2026-11-14',
		href: '#',
	},
	{
		title: 'Senate resolution on student welfare reporting',
		type: 'Resolution',
		reference: 'DOC-RES-2026-019',
		date: '2026-11-02',
		href: '#',
	},
	{
		title: 'Memorandum to the University on Secretariat digitisation',
		type: 'Correspondence',
		reference: 'DOC-COR-2026-104',
		date: '2026-10-28',
		href: '#',
	},
	{
		title: 'Handover notes, previous administration',
		type: 'Handover',
		reference: 'DOC-HND-2025-001',
		date: '2025-09-30',
		href: '#',
	},
	{
		title: 'Association registration record template',
		type: 'Registration',
		reference: 'DOC-REG-001',
		date: '2026-09-15',
		href: '#',
	},
];
