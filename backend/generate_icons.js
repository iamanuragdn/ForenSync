const fs = require('fs');
const path = require('path');
const syllabusData = require('./syllabusData.js');

const iconMappingRules = [
    { regex: /math/i, icon: 'Calculator' },
    { regex: /physic/i, icon: 'Zap' },
    { regex: /electric/i, icon: 'Zap' },
    { regex: /graphic/i, icon: 'Ruler' },
    { regex: /communication/i, icon: 'MessageSquare' },
    { regex: /ethic/i, icon: 'Scale' },
    { regex: /python|c\+\+|program/i, icon: 'Code' },
    { regex: /logic/i, icon: 'Laptop' },
    { regex: /forensic/i, icon: 'Shield' },
    { regex: /environment/i, icon: 'Leaf' },
    { regex: /data structure/i, icon: 'Workflow' },
    { regex: /algorithm/i, icon: 'Workflow' },
    { regex: /database/i, icon: 'Database' },
    { regex: /cyber|secur|crypt/i, icon: 'Lock' },
    { regex: /network/i, icon: 'Network' },
    { regex: /operating system/i, icon: 'Monitor' },
    { regex: /web/i, icon: 'Globe' },
    { regex: /economic|manage/i, icon: 'Briefcase' },
    { regex: /chemistry/i, icon: 'FlaskConical' },
    { regex: /biology/i, icon: 'Microscope' },
    { regex: /english|language/i, icon: 'Languages' },
    { regex: /computer/i, icon: 'Laptop' },
    { regex: /law/i, icon: 'Scale' },
    { regex: /fingerprint/i, icon: 'Fingerprint' },
    { regex: /crime/i, icon: 'Search' },
    { regex: /microprocessor/i, icon: 'Cpu' },
    { regex: /practical/i, icon: 'FlaskConical' },
    { regex: /evidence/i, icon: 'Search' },
    { regex: /laboratory/i, icon: 'Microscope' }
];

let subjectsMap = {};

for (const courseKey in syllabusData) {
    const course = syllabusData[courseKey];
    if (course.semesters) {
        for (const semKey in course.semesters) {
            const semester = course.semesters[semKey];
            for (const subjectId in semester) {
                const subject = semester[subjectId];
                if (subject.name) {
                    subjectsMap[subjectId] = subject.name;
                }
            }
        }
    }
}

let iconImports = new Set(['Book']); // default Fallback
let mapEntries = [];

for (const [id, name] of Object.entries(subjectsMap)) {
    let assignedIcon = 'Book'; // default
    for (const rule of iconMappingRules) {
        if (rule.regex.test(name)) {
            assignedIcon = rule.icon;
            break;
        }
    }
    iconImports.add(assignedIcon);
    mapEntries.push(`  "${id}": ${assignedIcon}, // ${name}`);
}

const fileContent = `import { ${Array.from(iconImports).join(', ')} } from 'lucide-react';

export const subjectIconMap = {
${mapEntries.join('\n')}
};

export const FallbackIcon = Book;
`;

fs.writeFileSync('../frontend/src/utils/iconMap.js', fileContent, 'utf-8');
console.log('Successfully updated iconMap.js');
