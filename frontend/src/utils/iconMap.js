import { Book, Calculator, Zap, Ruler, MessageSquare, Code, Scale, Laptop, Shield, Leaf, Workflow, Database, Lock, Network, Monitor, Globe, Briefcase, FlaskConical, Languages, Fingerprint, Microscope } from 'lucide-react';

export const subjectIconMap = {
  "CTBT-BSC-101": Calculator, // Engineering Mathematics-I
  "CTBT-BSC-102": Zap, // Engineering Physics
  "CTBT-ESC-101": Zap, // Basics of Electrical Engineering
  "CTBT-ESC-103": Ruler, // Engineering Graphics
  "CTBT-HSM-101": MessageSquare, // Communication Skills
  "CTBT-ESC-102": Code, // Programming for Problem Solving
  "CTBT-BSC-102L": Zap, // Engineering Physics Laboratory
  "CTBT-ESC-103L": Ruler, // Engineering Graphics Laboratory
  "CTBT-ESC-102L": Code, // Programming for Problem Solving Laboratory
  "CTBT-BSC-201": Calculator, // Engineering Mathematics-II
  "CTBT-HSM-201": Scale, // Professional Ethics
  "CTBT-PCC-201": Code, // Object Oriented Programming with C++
  "CTBT-ESC-201": Laptop, // Digital Logic Design
  "CTBT-EMC-201": Shield, // Fundamentals of Forensic Science and Laws
  "CTBT-EMC-202": Leaf, // Environment Science
  "CTBT-PCC-201L": Code, // Object Oriented Programming with C++ Laboratory
  "CTBT-ESC-201L": Laptop, // Digital Logic Design Laboratory
  "CTBT-BSC-301": Calculator, // Engineering Mathematics - 3
  "CTBT-PCC-301": Workflow, // Data Structure & Algorithms
  "CTBT-PCC-302": Database, // Database Management Systems
  "CTBT-PCC-303": Code, // Computer Programming with Python
  "CTBT-PCC-304": Laptop, // Computer Organization & Microprocessors
  "CTBT-ESC-301": Lock, // Essentials of Cyber Security
  "CTBT-PCC-301L": Workflow, // Data Structure & Algorithms Laboratory
  "CTBT-PCC-302L": Database, // Database Management Systems Laboratory
  "CTBT-PCC-303L": Code, // Computer Programming with Python Laboratory
  "CTBT-PCC-304L": Laptop, // Computer Organization & Microprocessors Laboratory
  "CTBT-ESC-401": Calculator, // Engineering Mathematics - 4
  "CTBT-PCC-401": Network, // Computer Networks
  "CTBT-PCC-402": Monitor, // Operating System
  "CTBT-PCC-403": Lock, // Cryptography
  "CTBT-PCC-404": Globe, // Web Application Development
  "CTBT-HSC-401": Briefcase, // Engineering Economics & Management
  "CTBT-PCC-401L": Network, // Computer Network Laboratory
  "CTBT-PCC-402L": Monitor, // Operating System Laboratory
  "CTBT-PCC-403L": Lock, // Cryptography Laboratory
  "CTBT-PCC-404L": Globe, // Web Application Development Laboratory
  "BSC-MJ-101": Shield, // Introduction to Forensic Science
  "BSC-MJ-102": Briefcase, // Crime Scene Management & Criminal Profiling
  "BSC-MN-103": FlaskConical, // General Chemistry-I
  "BSC-MN-104": Zap, // General Physics-I
  "BSC-AE-105": Languages, // English Language Skills-I
  "BSC-SE-106": Laptop, // Basics of Computers
  "BSC-VA-107": Leaf, // Environmental Studies
  "BSC-PR-10F": FlaskConical, // Practical-I
  "BSC-MJ-201": Scale, // Criminal and Evidence Law
  "BSC-MJ-202": Fingerprint, // Fingerprint Science
  "BSC-MN-203": Microscope, // General Biology-I
  "BSC-MN-204": Zap, // General Physics-II
  "BSC-AE-205": Languages, // English Language Skills-II
  "BSC-SE-206": Book, // Financial Literacy
  "BSC-VA-207": Book, // Indian Knowledge System
  "BSC-PR-208": FlaskConical, // Practical-II
};

export const FallbackIcon = Book;
