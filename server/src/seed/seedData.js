import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Lead from '../models/Lead.js';
import Interaction from '../models/Interaction.js';
import Customer from '../models/Customer.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import WorkLog from '../models/WorkLog.js';
import Proposal from '../models/Proposal.js';
import Payment from '../models/Payment.js';
import Notification from '../models/Notification.js';

const daysFromNow = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};

const runSeed = async () => {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Lead.deleteMany({}),
    Interaction.deleteMany({}),
    Customer.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    WorkLog.deleteMany({}),
    Proposal.deleteMany({}),
    Payment.deleteMany({}),
    Notification.deleteMany({})
  ]);

  const adminHash = await User.hashPassword('Admin@123');
  const leadHash = await User.hashPassword('Leader@123');
  const devHash = await User.hashPassword('Dev@123');

  const [admin, leader, dev1, dev2] = await User.create([
    {
      name: 'Aarav Mehta',
      email: 'admin@teamflow.io',
      passwordHash: adminHash,
      role: 'admin',
      title: 'Agency Founder & Admin',
      phone: '+91 98765 00001'
    },
    {
      name: 'Priya Sharma',
      email: 'leader@teamflow.io',
      passwordHash: leadHash,
      role: 'team_leader',
      title: 'Delivery Team Lead',
      phone: '+91 98765 00002'
    },
    {
      name: 'Rohan Verma',
      email: 'rohan@teamflow.io',
      passwordHash: devHash,
      role: 'developer',
      title: 'Full-Stack Developer',
      phone: '+91 98765 00003'
    },
    {
      name: 'Sneha Nair',
      email: 'sneha@teamflow.io',
      passwordHash: devHash,
      role: 'developer',
      title: 'UI/UX & Frontend Developer',
      phone: '+91 98765 00004'
    }
  ]);

  const [lead1, lead2, lead3, lead4, lead5] = await Lead.create([
    {
      leadId: 'LD-1001',
      contactName: 'Vikram Kapoor',
      companyName: 'FinEdge Advisory',
      email: 'vikram@finedge.in',
      phone: '+91 98111 22334',
      businessType: 'FinTech',
      source: 'LinkedIn',
      serviceRequested: 'Client Dashboard & Portfolio Portal',
      estimatedBudget: 4500,
      assignedTo: leader._id,
      status: 'Follow Up',
      nextFollowUpDate: daysFromNow(2),
      notes: 'Looking for React + Node.js portal with role-based access.',
      statusHistory: [{ status: 'New Lead', changedBy: admin._id, note: 'Inbound LinkedIn inquiry' }, { status: 'Follow Up', changedBy: leader._id, note: 'Shared v1 scope & quote' }],
      createdBy: admin._id,
      updatedBy: leader._id
    },
    {
      leadId: 'LD-1002',
      contactName: 'Elena Rostova',
      companyName: 'Nordic Roasters',
      email: 'elena@nordicroasters.com',
      phone: '+44 7700 900123',
      businessType: 'E-Commerce',
      source: 'Website Inquiry',
      serviceRequested: 'Custom Shopify + Subscription Storefront',
      estimatedBudget: 3200,
      assignedTo: dev1._id,
      status: 'Follow Up',
      nextFollowUpDate: daysFromNow(-1),
      notes: 'Discovery call scheduled; overdue follow-up from yesterday.',
      statusHistory: [{ status: 'New Lead', changedBy: admin._id, note: 'Website form' }],
      createdBy: admin._id,
      updatedBy: admin._id
    },
    {
      leadId: 'LD-1003',
      contactName: 'Marcus Vance',
      companyName: 'Apex Logistics',
      email: 'marcus@apexlogistics.io',
      phone: '+1 415 555 0198',
      businessType: 'Logistics',
      source: 'Referrals',
      serviceRequested: 'Fleet Tracking Web App',
      estimatedBudget: 7800,
      assignedTo: admin._id,
      status: 'Negotiation',
      notes: 'Converted into active client project.',
      statusHistory: [{ status: 'New Lead', changedBy: admin._id, note: 'Referred by existing client' }, { status: 'Negotiation', changedBy: admin._id, note: 'Signed agreement' }],
      createdBy: admin._id,
      updatedBy: admin._id
    },
    {
      leadId: 'LD-1004',
      contactName: 'Nadia Al-Mansoor',
      companyName: 'Oasis Health',
      email: 'nadia@oasishealth.ae',
      phone: '+971 50 555 0144',
      businessType: 'Healthcare',
      source: 'Freelancing Platforms',
      serviceRequested: 'Telehealth Booking MVP',
      estimatedBudget: 6000,
      assignedTo: leader._id,
      status: 'Negotiation',
      nextFollowUpDate: daysFromNow(1),
      notes: 'Reviewing milestone payment schedule.',
      statusHistory: [{ status: 'New Lead', changedBy: leader._id, note: 'Upwork invite' }],
      createdBy: leader._id,
      updatedBy: leader._id
    },
    {
      leadId: 'LD-1005',
      contactName: 'Daniel Cho',
      companyName: 'PixelCraft Studio',
      email: 'daniel@pixelcraft.co',
      phone: '+1 212 555 0172',
      businessType: 'Creative Agency',
      source: 'Instagram',
      serviceRequested: 'Portfolio Redesign',
      estimatedBudget: 1800,
      assignedTo: dev2._id,
      status: 'New Lead',
      nextFollowUpDate: daysFromNow(3),
      notes: 'Initial outreach pending.',
      statusHistory: [{ status: 'New Lead', changedBy: admin._id, note: 'DM inquiry' }],
      createdBy: admin._id,
      updatedBy: admin._id
    }
  ]);

  const [customer1, customer2] = await Customer.create([
    {
      customerId: 'CUS-1001',
      contactName: 'Marcus Vance',
      companyName: 'Apex Logistics',
      email: 'marcus@apexlogistics.io',
      phone: '+1 415 555 0198',
      businessType: 'Logistics',
      originalLead: lead3._id,
      accountOwner: admin._id,
      notes: 'Primary logistics client.',
      createdBy: admin._id
    },
    {
      customerId: 'CUS-1002',
      contactName: 'kavita Rao',
      companyName: 'GreenLeaf Organics',
      email: 'kavita@greenleaforganics.in',
      phone: '+91 98200 11223',
      businessType: 'Retail',
      accountOwner: leader._id,
      notes: 'Retainer & B2B ordering portal client.',
      createdBy: admin._id
    }
  ]);

  lead3.convertedCustomer = customer1._id;
  await lead3.save();

  const [project1, project2] = await Project.create([
    {
      projectId: 'PRJ-1001',
      name: 'Apex Fleet Tracking Portal',
      customer: customer1._id,
      originalLead: lead3._id,
      description: 'Real-time dispatch, driver assignment, and route status dashboard.',
      serviceType: 'Full-Stack Web App',
      budget: 7800,
      startDate: daysFromNow(-15),
      deadline: daysFromNow(14),
      projectLead: leader._id,
      assignedMembers: [leader._id, dev1._id, dev2._id],
      status: 'In Progress',
      progress: 50,
      paymentStatus: 'Partially Paid',
      activityHistory: [{ action: 'Project Created', performedBy: admin._id, details: 'Converted from LD-1003' }],
      createdBy: admin._id
    },
    {
      projectId: 'PRJ-1002',
      name: 'GreenLeaf B2B Ordering System',
      customer: customer2._id,
      description: 'Wholesale catalog, bulk cart, and order tracking.',
      serviceType: 'E-Commerce Portal',
      budget: 4200,
      startDate: daysFromNow(-20),
      deadline: daysFromNow(4),
      projectLead: leader._id,
      assignedMembers: [leader._id, dev1._id],
      status: 'Under Review',
      progress: 67,
      paymentStatus: 'Pending',
      activityHistory: [{ action: 'Project Created', performedBy: admin._id, details: 'Initial setup' }],
      createdBy: admin._id
    }
  ]);

  const [task1, task2, task3, task4, task5] = await Task.create([
    {
      taskId: 'TSK-1001',
      project: project1._id,
      title: 'Design database schema & API auth',
      description: 'Set up MongoDB models and JWT middleware.',
      assignee: dev1._id,
      priority: 'High',
      status: 'Completed',
      startDate: daysFromNow(-14),
      dueDate: daysFromNow(-8),
      createdBy: leader._id
    },
    {
      taskId: 'TSK-1002',
      project: project1._id,
      title: 'Build dispatch map & live status table',
      description: 'Implement responsive table and route filters.',
      assignee: dev2._id,
      priority: 'Urgent',
      status: 'In Progress',
      startDate: daysFromNow(-6),
      dueDate: daysFromNow(-1), // Overdue
      comments: [{ author: dev2._id, text: 'Table complete, wiring live filter endpoints today.' }],
      createdBy: leader._id
    },
    {
      taskId: 'TSK-1003',
      project: project1._id,
      title: 'Driver mobile check-in endpoint',
      description: 'REST endpoint for driver status updates.',
      assignee: dev1._id,
      priority: 'Medium',
      status: 'Blocked',
      startDate: daysFromNow(-3),
      dueDate: daysFromNow(3),
      comments: [{ author: dev1._id, text: 'Waiting on client GPS payload specification.' }],
      createdBy: leader._id
    },
    {
      taskId: 'TSK-1004',
      project: project1._id,
      title: 'QA & deployment checklist',
      description: 'Verify RBAC and staging deploy.',
      assignee: leader._id,
      priority: 'Medium',
      status: 'Completed',
      startDate: daysFromNow(-5),
      dueDate: daysFromNow(5),
      createdBy: leader._id
    },
    {
      taskId: 'TSK-1005',
      project: project2._id,
      title: 'Wholesale pricing tier module',
      description: 'Apply tiered discounts per customer group.',
      assignee: dev1._id,
      priority: 'High',
      status: 'Completed',
      startDate: daysFromNow(-10),
      dueDate: daysFromNow(-2),
      createdBy: leader._id
    }
  ]);

  await Interaction.create([
    {
      lead: lead1._id,
      type: 'Online Meeting',
      interactionDate: daysFromNow(-3),
      summary: 'Walked through FinEdge portal requirements and user roles.',
      outcome: 'Client requested formal proposal',
      personResponsible: leader._id,
      nextFollowUpDate: daysFromNow(2),
      createdBy: leader._id
    },
    {
      lead: lead2._id,
      type: 'Email',
      interactionDate: daysFromNow(-4),
      summary: 'Sent discovery call agenda and calendar link.',
      outcome: 'Awaiting confirmation',
      personResponsible: dev1._id,
      nextFollowUpDate: daysFromNow(-1),
      createdBy: dev1._id
    },
    {
      lead: lead4._id,
      type: 'WhatsApp',
      interactionDate: daysFromNow(-1),
      summary: 'Discussed 3-milestone payment split.',
      outcome: 'Client reviewing with co-founder',
      personResponsible: leader._id,
      nextFollowUpDate: daysFromNow(1),
      createdBy: leader._id
    }
  ]);

  await WorkLog.create([
    {
      user: dev1._id,
      project: project1._id,
      task: task1._id,
      date: daysFromNow(-2),
      workDescription: 'Completed auth middleware and role-based route guards.',
      hoursSpent: 5.5,
      progressUpdate: 'Backend auth ready for frontend integration',
      createdBy: dev1._id
    },
    {
      user: dev2._id,
      project: project1._id,
      task: task2._id,
      date: daysFromNow(-1),
      workDescription: 'Built dispatch table UI and responsive mobile cards.',
      hoursSpent: 6,
      progressUpdate: 'UI 85% complete',
      createdBy: dev2._id
    },
    {
      user: dev1._id,
      project: project2._id,
      task: task5._id,
      date: new Date(),
      workDescription: 'Tested wholesale tier pricing edge cases.',
      hoursSpent: 4,
      progressUpdate: 'Ready for client review',
      createdBy: dev1._id
    }
  ]);

  await Proposal.create([
    {
      proposalId: 'PRP-1001',
      lead: lead1._id,
      title: 'FinEdge Client Portal MVP Proposal',
      description: '6-week MERN build for client onboarding and portfolio reporting.',
      proposedScope: 'Auth & RBAC, Client Dashboard, Document Vault, Admin Console',
      quotedAmount: 4500,
      dateSent: daysFromNow(-2),
      validityDate: daysFromNow(12),
      status: 'Sent',
      version: 1,
      revisions: [{ version: 1, quotedAmount: 4500, proposedScope: 'Auth & RBAC, Client Dashboard, Document Vault, Admin Console', status: 'Sent', updatedBy: leader._id, note: 'Initial quote sent' }],
      createdBy: leader._id
    },
    {
      proposalId: 'PRP-1002',
      customer: customer1._id,
      lead: lead3._id,
      title: 'Apex Fleet Tracking Phase 1',
      description: 'Full-stack fleet dispatch and driver check-in system.',
      proposedScope: 'Dispatch Portal, Driver API, Reporting Dashboard',
      quotedAmount: 7800,
      dateSent: daysFromNow(-20),
      validityDate: daysFromNow(-5),
      status: 'Accepted',
      version: 1,
      revisions: [{ version: 1, quotedAmount: 7800, proposedScope: 'Dispatch Portal, Driver API, Reporting Dashboard', status: 'Accepted', updatedBy: admin._id, note: 'Accepted by client' }],
      createdBy: admin._id
    }
  ]);

  await Payment.create([
    {
      paymentId: 'PAY-1001',
      project: project1._id,
      customer: customer1._id,
      amount: 3900,
      paymentDate: daysFromNow(-14),
      paymentMethod: 'Bank Transfer',
      reference: 'WIRE-APX-001',
      notes: '50% upfront milestone deposit',
      createdBy: admin._id
    }
  ]);

  await Notification.create([
    {
      recipient: dev2._id,
      eventType: 'task_assigned',
      title: 'Task Due Soon',
      message: 'TSK-1002 (Build dispatch map & live status table) is overdue.',
      relatedModel: 'Task',
      relatedId: task2._id,
      link: '/tasks'
    },
    {
      recipient: leader._id,
      eventType: 'follow_up_reminder',
      title: 'Upcoming Follow-up',
      message: 'Follow up with Nadia Al-Mansoor (Oasis Health) tomorrow.',
      relatedModel: 'Lead',
      relatedId: lead4._id,
      link: '/follow-ups'
    },
    {
      recipient: admin._id,
      eventType: 'payment_recorded',
      title: 'Payment Recorded',
      message: 'PAY-1001 ($3,900) recorded for Apex Fleet Tracking Portal.',
      relatedModel: 'Payment',
      relatedId: project1._id,
      link: '/payments'
    }
  ]);

  console.log('Seed completed successfully!');
  console.log('Demo accounts:');
  console.log('  Admin:       admin@teamflow.io / Admin@123');
  console.log('  Team Leader: leader@teamflow.io / Leader@123');
  console.log('  Developer 1: rohan@teamflow.io / Dev@123');
  console.log('  Developer 2: sneha@teamflow.io / Dev@123');

  await mongoose.connection.close();
};

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
