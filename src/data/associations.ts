export type AssociationType = 'Faculty' | 'Departmental' | 'Tribal' | 'Campus';

export interface Association {
	name: string;
	type: AssociationType;
	executiveLead: string;
	tenureEnds: string;
}

export const associations: Association[] = [
	{
		name: 'Faculty of Science Students Association',
		type: 'Faculty',
		executiveLead: 'To be announced',
		tenureEnds: '2027-08-31',
	},
	{
		name: 'Faculty of Law Students Association',
		type: 'Faculty',
		executiveLead: 'To be announced',
		tenureEnds: '2027-08-31',
	},
	{
		name: 'Department of Computer Science Students Association',
		type: 'Departmental',
		executiveLead: 'To be announced',
		tenureEnds: '2027-08-31',
	},
	{
		name: 'Campus Fellowship of Students',
		type: 'Campus',
		executiveLead: 'To be announced',
		tenureEnds: '2027-06-30',
	},
];
