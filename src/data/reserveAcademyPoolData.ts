// ============================================================================
// REAL RESERVE & ACADEMY PLAYER DATABASE FOR ALL 20 CLUBS (360 REAL PLAYERS)
// File: src/data/reserveAcademyPoolData.ts
// ============================================================================

import {
  ClubEntity,
  DynastyPlayerEntity,
  TacticalPosition,
  computePositionAwareOverall,
} from '../types/dynasty';
import { RATIONALIZED_CAP_RULES } from '../engine/dynamicTraitsAndSalaryEngine';

type CompactReserveTuple = [
  name: string,
  pos: TacticalPosition,
  age: number,
  ovr: number,
  pot: number
];

export interface ClubReserveTemplate {
  clubKey: string;
  matchKeywords: string[];
  players: CompactReserveTuple[];
}

export const REAL_CLUB_RESERVE_TEMPLATES: ClubReserveTemplate[] = [
  {
    clubKey: 'real_madrid',
    matchKeywords: ['real madrid', 'madrid'],
    players: [
      ['Fran González', 'GK', 20, 67, 84],
      ['Diego Piñeiro', 'GK', 21, 65, 79],
      ['Raúl Asencio', 'CB', 22, 73, 85],
      ['Jacobo Ramón', 'CB', 20, 68, 84],
      ['Lorenzo Aguado', 'RB', 22, 67, 79],
      ['Youssef Enríquez', 'LB', 19, 66, 83],
      ['David Jiménez', 'RB', 21, 66, 80],
      ['Jesús Fortea', 'RB', 18, 65, 86],
      ['Chema Andrés', 'CDM', 20, 68, 83],
      ['Manuel Ángel', 'CM', 21, 68, 82],
      ['César Palacios', 'CAM', 20, 67, 82],
      ['Pol Fortuny', 'CAM', 20, 66, 81],
      ['Jeremy de León', 'RW', 21, 66, 79],
      ['Roberto Martín', 'CM', 19, 64, 80],
      ['Gonzalo García', 'ST', 21, 70, 84],
      ['Víctor Muñoz', 'LW', 21, 67, 80],
      ['Daniel Yáñez', 'RW', 18, 65, 85],
      ['Álvaro Ginés', 'ST', 20, 65, 81],
    ],
  },
  {
    clubKey: 'fc_barcelona',
    matchKeywords: ['barcelona', 'barca', 'catalan'],
    players: [
      ['Ander Astralaga', 'GK', 21, 68, 82],
      ['Diego Kochen', 'GK', 19, 66, 85],
      ['Sergi Domínguez', 'CB', 20, 69, 83],
      ['Andrés Cuenca', 'CB', 18, 66, 85],
      ['Alexis Olmedo', 'CB', 19, 65, 81],
      ['Álvaro Cortés', 'CB', 20, 65, 80],
      ['Landry Farré', 'RB', 18, 64, 82],
      ['Albert Navarro', 'LB', 18, 64, 81],
      ['Unai Hernández', 'CM', 20, 70, 84],
      ['Aleix Garrido', 'CM', 21, 68, 82],
      ['Noah Darvich', 'CAM', 18, 67, 86],
      ['Quim Junyent', 'CM', 18, 65, 84],
      ['Pedro Soma', 'CDM', 19, 65, 81],
      ['Guille Fernández', 'CM', 17, 66, 87],
      ['Dani Rodríguez', 'LW', 19, 68, 84],
      ['Toni Fernández', 'ST', 17, 66, 87],
      ['Óscar Ureña', 'RW', 21, 67, 79],
      ['Juan Hernández', 'LW', 18, 64, 82],
    ],
  },
  {
    clubKey: 'manchester_city',
    matchKeywords: ['manchester city', 'man city', 'manchester ship', 'manchester ct', 'man_city'],
    players: [
      ['True Grant', 'GK', 19, 64, 80],
      ['Spike Brits', 'GK', 18, 62, 81],
      ['Jahmai Simpson-Pusey', 'CB', 19, 69, 84],
      ['Callum Doyle', 'CB', 21, 72, 84],
      ['Lakyle Samuel', 'RB', 19, 65, 80],
      ['Max Alleyne', 'CB', 20, 66, 82],
      ['Jadel Katongo', 'RB', 20, 66, 80],
      ['Stephen Mfuni', 'CB', 17, 63, 84],
      ["Nico O'Reilly", 'CAM', 20, 70, 85],
      ['Jacob Wright', 'CDM', 19, 68, 83],
      ['Mahamadou Susoho', 'CDM', 20, 67, 82],
      ['Divine Mukasa', 'CAM', 18, 65, 85],
      ['Charlie Gray', 'CM', 19, 64, 80],
      ['Farid Alfa-Ruprecht', 'RW', 19, 65, 81],
      ['Will Dickson', 'ST', 20, 66, 80],
      ['Justin Oboavwoduo', 'ST', 18, 65, 83],
      ['Emilio Lawrence', 'LW', 19, 65, 81],
      ['Reigan Heskey', 'LW', 17, 63, 84],
    ],
  },
  {
    clubKey: 'arsenal',
    matchKeywords: ['arsenal', 'meriam'],
    players: [
      ['Tommy Setford', 'GK', 19, 66, 83],
      ['Jack Porter', 'GK', 17, 61, 81],
      ['Ayden Heaven', 'CB', 18, 67, 84],
      ['Josh Nichols', 'RB', 18, 65, 81],
      ['Maldini Kacurri', 'CB', 19, 64, 80],
      ['Brayden Clarke', 'CB', 18, 63, 81],
      ['Zane Monlouis', 'CB', 21, 65, 78],
      ['Elian Quesada-Thorn', 'LB', 20, 64, 79],
      ["Salah-Eddine Oulad M'Hand", 'CM', 21, 68, 81],
      ['Michal Rosiak', 'CDM', 19, 66, 81],
      ['Jimi Gower', 'CM', 20, 65, 79],
      ['Harrison Dudziak', 'CAM', 19, 64, 79],
      ['Dan Casey', 'CAM', 18, 63, 81],
      ['Louie Copley', 'CM', 18, 63, 80],
      ['Nathan Butler-Oyedeji', 'ST', 22, 67, 78],
      ['Khayon Edwards', 'ST', 21, 66, 79],
      ['Ismeal Kabia', 'RW', 19, 65, 82],
      ['Charles Sagoe Jr', 'LW', 20, 66, 80],
    ],
  },
  {
    clubKey: 'liverpool',
    matchKeywords: ['liverpool', 'red liverpool'],
    players: [
      ['Harvey Davies', 'GK', 21, 66, 79],
      ['Kornel Misciur', 'GK', 18, 62, 80],
      ['Amara Nallo', 'CB', 18, 66, 84],
      ['Carter Pinnington', 'CB', 18, 63, 80],
      ['Luca Stephenson', 'RB', 21, 66, 78],
      ['Calum Scanlon', 'LB', 20, 66, 81],
      ['Josh Davidson', 'RB', 19, 64, 79],
      ['Wellity Lucky', 'CB', 19, 64, 81],
      ['Tyler Morton', 'CDM', 22, 73, 83],
      ['James McConnell', 'CDM', 20, 69, 82],
      ['Trey Nyoni', 'CM', 18, 68, 87],
      ['Kieran Morrison', 'CAM', 18, 65, 83],
      ['Dominic Corness', 'CM', 22, 66, 78],
      ['Tommy Pilling', 'CM', 20, 64, 79],
      ['Jayden Danns', 'ST', 19, 70, 85],
      ['Ben Doak', 'RW', 19, 72, 86],
      ['Kaide Gordon', 'RW', 20, 68, 82],
      ['Ranel Young', 'ST', 19, 64, 80],
    ],
  },
  {
    clubKey: 'bayern_munich',
    matchKeywords: ['bayern', 'munich', 'munchen'],
    players: [
      ['Max Schmitt', 'GK', 19, 65, 82],
      ['Anthony Pavlešić', 'GK', 19, 63, 80],
      ['Tarek Buchmann', 'CB', 20, 68, 84],
      ['Adam Aznou', 'LB', 19, 69, 86],
      ['Benedikt Wimmer', 'CB', 20, 65, 79],
      ['Grayson Dettoni', 'CB', 20, 64, 79],
      ['Vincent Manuba', 'RB', 19, 64, 80],
      ['Maximilian Hennig', 'LB', 18, 64, 81],
      ['Noel Aseko Nkili', 'CDM', 19, 66, 82],
      ['Javier Fernández', 'CM', 18, 67, 85],
      ['Lovro Zvonarek', 'CAM', 20, 70, 84],
      ['Jonathan Asp Jensen', 'CAM', 19, 66, 82],
      ['Mudaser Sadat', 'CM', 18, 63, 80],
      ['Guido Della Rovere', 'CAM', 18, 64, 83],
      ['Nestory Irankunda', 'RW', 19, 71, 86],
      ['Gibson Nana Adu', 'ST', 17, 63, 84],
      ['Jonah Kusi-Asare', 'ST', 18, 66, 85],
      ['Emirhan Demircan', 'LW', 20, 65, 80],
    ],
  },
  {
    clubKey: 'inter_milan',
    matchKeywords: ['inter', 'lombardia'],
    players: [
      ['Alessandro Calligaris', 'GK', 20, 65, 80],
      ['Matteo Zamarian', 'GK', 19, 63, 79],
      ['Giacomo Stabile', 'CB', 20, 67, 82],
      ['Christos Alexiou', 'CB', 20, 66, 81],
      ['Mike Aidoo', 'RB', 20, 65, 80],
      ['Matteo Cocchi', 'LB', 18, 65, 83],
      ['Gabriele Re Cecconi', 'CB', 19, 64, 80],
      ['Yvan Maye', 'CB', 19, 63, 79],
      ['Thomas Berenbruch', 'CM', 20, 68, 84],
      ['Luka Topalović', 'CAM', 19, 68, 85],
      ['Aleksandar Stanković', 'CDM', 19, 69, 84],
      ['Mattia Zanchetta', 'CDM', 19, 65, 80],
      ['Issiaka Kamate', 'RW', 20, 67, 82],
      ['Daniele Quieto', 'CAM', 19, 65, 81],
      ['Matteo Spinaccè', 'ST', 19, 65, 81],
      ['Giacomo De Pieri', 'RW', 18, 65, 83],
      ['Jan Żuberek', 'ST', 21, 66, 79],
      ['Amadou Sarr', 'ST', 20, 66, 80],
    ],
  },
  {
    clubKey: 'ac_milan',
    matchKeywords: ['ac milan', 'milan', 'rosso'],
    players: [
      ['Lorenzo Torriani', 'GK', 20, 68, 84],
      ['Lapo Nava', 'GK', 21, 65, 79],
      ['Davide Bartesaghi', 'LB', 19, 68, 84],
      ['Álex Jiménez', 'RB', 20, 71, 85],
      ['Andrei Coubiș', 'CB', 21, 66, 80],
      ['Dorian Paloschi', 'CB', 19, 64, 80],
      ['Adam Bakoune', 'RB', 19, 65, 81],
      ['Vittorio Magni', 'RB', 19, 64, 80],
      ['Kevin Zeroli', 'CM', 20, 70, 85],
      ['Silvano Vos', 'CDM', 20, 69, 83],
      ['Mattia Liberali', 'CAM', 18, 68, 87],
      ['Christian Comotto', 'CM', 17, 64, 85],
      ['Dariusz Stalmach', 'CM', 19, 65, 80],
      ['Emanuele Sala', 'CDM', 18, 63, 81],
      ['Francesco Camarda', 'ST', 17, 69, 89],
      ['Chaka Traorè', 'LW', 20, 68, 83],
      ['Diego Sia', 'LW', 19, 65, 81],
      ['Maximilian Ibrahimović', 'LW', 18, 63, 80],
    ],
  },
  {
    clubKey: 'juventus',
    matchKeywords: ['juventus', 'juve', 'turin'],
    players: [
      ['Giovanni Daffara', 'GK', 20, 67, 83],
      ['Simone Scaglia', 'GK', 20, 64, 79],
      ['Jonas Rouhi', 'LB', 21, 69, 82],
      ['Javier Gil', 'CB', 19, 66, 83],
      ['Pedro Felipe', 'CB', 21, 67, 81],
      ['Riccardo Turicchia', 'LB', 22, 68, 79],
      ['Filippo Pagnucco', 'LB', 19, 64, 80],
      ['Lorenzo Villa', 'CB', 21, 64, 78],
      ['Vasilije Adžić', 'CAM', 19, 71, 87],
      ['Luis Hasa', 'CAM', 21, 69, 83],
      ['Augusto Owusu', 'CM', 20, 65, 80],
      ['Clemente Perotti', 'RB', 22, 65, 78],
      ['Nicolò Ledonne', 'CAM', 21, 65, 79],
      ['Giacomo Faticanti', 'CDM', 20, 68, 82],
      ['Lorenzo Anghelè', 'ST', 20, 67, 82],
      ['Tommaso Mancini', 'ST', 20, 66, 81],
      ['Simone Guerra', 'ST', 23, 67, 75],
      ['Diego Pugno', 'ST', 19, 64, 81],
    ],
  },
  {
    clubKey: 'paris_saint_germain',
    matchKeywords: ['paris', 'psg'],
    players: [
      ['Bilal Laurendon', 'GK', 19, 64, 80],
      ['Louis Mouquet', 'GK', 20, 64, 79],
      ['Yoram Zague', 'RB', 19, 69, 84],
      ['Joane Gadou', 'CB', 18, 68, 86],
      ['Naoufel El Hannach', 'CB', 18, 65, 82],
      ['Axel Tape', 'CB', 18, 65, 83],
      ['Serif Nhaga', 'LB', 19, 65, 81],
      ['Oumar Camara', 'RW', 18, 64, 82],
      ['Senny Mayulu', 'CM', 19, 72, 87],
      ['Ayman Kari', 'CM', 20, 69, 84],
      ['Ethan Mbappé', 'CM', 18, 68, 84],
      ['Wassim Slama', 'CAM', 17, 63, 83],
      ['Abdou Khadre Diaw', 'CDM', 19, 64, 80],
      ['Yanis Khafi', 'CM', 19, 64, 80],
      ['Ibrahim Mbaye', 'RW', 17, 68, 88],
      ['Mahamadou Sangaré', 'ST', 18, 65, 84],
      ['Quentin Ndjantou', 'ST', 18, 64, 83],
      ['Ilyes Housni', 'ST', 20, 67, 81],
    ],
  },
  {
    clubKey: 'chelsea',
    matchKeywords: ['chelsea', 'lion london'],
    players: [
      ['Lucas Bergström', 'GK', 22, 67, 79],
      ['Eddie Beach', 'GK', 21, 64, 78],
      ['Josh Acheampong', 'RB', 19, 70, 86],
      ['Alfie Gilchrist', 'CB', 21, 70, 82],
      ['Bashir Humphreys', 'CB', 22, 71, 82],
      ['Ishe Samuels-Smith', 'LB', 19, 67, 84],
      ['Genesis Antwi', 'RB', 18, 64, 82],
      ['Harrison Murray-Campbell', 'CB', 19, 64, 80],
      ['Cesare Casadei', 'CM', 22, 73, 84],
      ['Leo Castledine', 'CAM', 19, 67, 82],
      ['Kiano Dyer', 'CM', 18, 66, 84],
      ['Samuel Rak-Sakyi', 'CDM', 20, 66, 81],
      ['Alex Matos', 'CM', 20, 67, 80],
      ['Harvey Vale', 'CAM', 21, 68, 80],
      ['Tyrique George', 'LW', 19, 70, 86],
      ['Shumaira Mheuka', 'ST', 17, 66, 87],
      ['Deivid Washington', 'ST', 20, 69, 84],
      ['Ronnie Stutter', 'ST', 20, 65, 79],
    ],
  },
  {
    clubKey: 'manchester_united',
    matchKeywords: ['manchester united', 'man united', 'manchester devil', 'manchester unified', 'man_united'],
    players: [
      ['Dermot Mee', 'GK', 22, 64, 76],
      ['Elyh Harrison', 'GK', 19, 65, 82],
      ['Harry Amass', 'LB', 18, 68, 85],
      ['Habeeb Ogunneye', 'RB', 19, 65, 81],
      ['Louis Jackson', 'CB', 19, 65, 81],
      ['Jack Kingdon', 'CB', 19, 64, 80],
      ['Sam Murray', 'LB', 20, 64, 78],
      ['Godwill Kukonki', 'CB', 17, 64, 85],
      ['Toby Collyer', 'CDM', 21, 71, 83],
      ['Dan Gore', 'CM', 20, 68, 82],
      ['Sekou Koné', 'CDM', 19, 68, 86],
      ['Jack Fletcher', 'CAM', 18, 66, 84],
      ['Tyler Fletcher', 'CM', 18, 64, 82],
      ['Jayce Fitzgerald', 'CM', 18, 64, 81],
      ['Ethan Wheatley', 'ST', 19, 67, 83],
      ['Chido Obi', 'ST', 17, 68, 88],
      ['Gabriele Biancheri', 'ST', 18, 65, 83],
      ['Ethan Ennis', 'RW', 20, 65, 80],
    ],
  },
  {
    clubKey: 'atletico_madrid',
    matchKeywords: ['atletico', 'atlético'],
    players: [
      ['Alejandro Iturbe', 'GK', 21, 69, 84],
      ['Antonio Gomis', 'GK', 22, 66, 79],
      ['Ilias Kostis', 'CB', 22, 69, 82],
      ['Gerónimo Spina', 'CB', 20, 66, 82],
      ['Javier Boñar', 'RB', 20, 66, 81],
      ['Julio Díaz', 'LB', 20, 65, 80],
      ['Dani Martínez', 'CB', 20, 64, 79],
      ['Carlos Giménez', 'RB', 22, 66, 78],
      ['Aitor Gismera', 'CDM', 21, 68, 81],
      ['Jano Monserrate', 'CAM', 19, 66, 83],
      ['Rayane Belaid', 'CAM', 20, 67, 83],
      ['Selu Diallo', 'CM', 21, 66, 79],
      ['Taufik Seidu', 'CM', 17, 63, 84],
      ['David Muñoz', 'CM', 20, 64, 79],
      ['Adrián Niño', 'ST', 20, 69, 84],
      ['Omar Janneh', 'ST', 18, 66, 84],
      ['Salim El Jebari', 'LW', 21, 68, 82],
      ['Abde Raihani', 'ST', 21, 67, 81],
    ],
  },
  {
    clubKey: 'borussia_dortmund',
    matchKeywords: ['dortmund', 'bvb'],
    players: [
      ['Marcel Lotka', 'GK', 23, 71, 80],
      ['Silas Ostrzinski', 'GK', 21, 65, 78],
      ['Filippo Mané', 'CB', 20, 68, 84],
      ['Almugera Kabar', 'LB', 19, 68, 85],
      ['Yannik Lührs', 'CB', 21, 67, 80],
      ['Ben Hüning', 'CB', 20, 64, 79],
      ['Tyler Meiser', 'CB', 18, 64, 82],
      ['Elias Benkara', 'CB', 18, 64, 83],
      ['Kjell Wätjen', 'CM', 19, 70, 86],
      ['Franz Roggow', 'CM', 22, 68, 79],
      ['Ayman Azhil', 'CDM', 23, 68, 77],
      ['Cole Campbell', 'RW', 19, 69, 85],
      ['Danylo Krevsun', 'CM', 20, 65, 81],
      ['Mussa Kaba', 'CDM', 17, 63, 84],
      ['Julian Hettwer', 'RW', 21, 69, 81],
      ['Paris Brunner', 'ST', 19, 69, 86],
      ['Mathis Albert', 'LW', 16, 63, 86],
      ['Ousmane Diallo', 'LW', 18, 65, 84],
    ],
  },
  {
    clubKey: 'bayer_leverkusen',
    matchKeywords: ['leverkusen', 'bayer'],
    players: [
      ['Niklas Lomb', 'GK', 23, 68, 75],
      ['Jesper Schlich', 'GK', 19, 62, 79],
      ['Andrea Natali', 'CB', 17, 66, 86],
      ['Ben Hawighorst', 'CB', 17, 63, 82],
      ['Reno Münz', 'CB', 19, 65, 81],
      ['Ferdinand Pohl', 'RB', 19, 63, 79],
      ['Bradley Ndi', 'CB', 18, 63, 80],
      ['Othniel Raterink', 'RB', 19, 65, 81],
      ['Francis Onyeka', 'CAM', 18, 67, 86],
      ['Noah Mbamba', 'CDM', 20, 69, 83],
      ['Ayman Aourir', 'CAM', 20, 67, 82],
      ['Mensur Mujkić', 'CM', 19, 64, 80],
      ['Madi Monamay', 'CB', 19, 65, 82],
      ['Raoul Petak', 'CM', 19, 63, 79],
      ['Artem Stepanov', 'ST', 18, 67, 85],
      ['Ken Izekor', 'ST', 18, 66, 84],
      ['Montrell Culbreath', 'RW', 18, 64, 82],
      ['Kerim Alajbegović', 'LW', 18, 65, 84],
    ],
  },
  {
    clubKey: 'tottenham_hotspur',
    matchKeywords: ['tottenham', 'spurs', 'bird london'],
    players: [
      ['Josh Keeley', 'GK', 21, 66, 80],
      ['Luca Gunter', 'GK', 20, 64, 80],
      ['Alfie Dorrington', 'CB', 20, 68, 84],
      ['Ashley Phillips', 'CB', 20, 70, 84],
      ['Dante Cassanova', 'RB', 20, 64, 79],
      ['Malachi Fagan-Walcott', 'CB', 23, 66, 76],
      ['Maxwell Robson', 'CB', 22, 65, 77],
      ['Leo Black', 'RB', 19, 64, 80],
      ['Jamie Donley', 'CAM', 20, 70, 84],
      ['George Abbott', 'CDM', 19, 67, 82],
      ['Tyrese Hall', 'CM', 19, 67, 84],
      ['Rio Kyerematen', 'CM', 20, 65, 80],
      ['Callum Olusesi', 'CM', 18, 65, 83],
      ['Oliver Irow', 'CM', 19, 64, 80],
      ['Will Lankshear', 'ST', 20, 69, 84],
      ['Mikey Moore', 'LW', 18, 71, 89],
      ['Jude Soonsup-Bell', 'ST', 21, 66, 79],
      ['Damola Ajayi', 'RW', 19, 65, 81],
    ],
  },
  {
    clubKey: 'ssc_napoli',
    matchKeywords: ['napoli'],
    players: [
      ['Claudio Turi', 'GK', 20, 64, 79],
      ['Nikita Contini', 'GK', 23, 69, 75],
      ["Luigi D'Avino", 'CB', 19, 65, 81],
      ['Christian Garofalo', 'CB', 18, 63, 80],
      ['Gianluca Mazzone', 'RB', 19, 63, 79],
      ['Francesco Stasi', 'LB', 19, 63, 79],
      ['Alfonso De Luca', 'CB', 19, 63, 78],
      ['Vittorio Gambardella', 'CB', 18, 62, 79],
      ['Gennaro Iaccarino', 'CM', 21, 66, 79],
      ['Francesco Gioielli', 'CM', 20, 66, 80],
      ['Lorenzo Russo', 'CM', 20, 65, 80],
      ['Matteo Marchisano', 'RB', 21, 65, 78],
      ['Alessandro Spavone', 'CAM', 21, 65, 79],
      ['Vincenzo Ballabile', 'CM', 19, 63, 79],
      ["Giuseppe D'Agostino", 'ST', 21, 66, 79],
      ['Emanuele Rao', 'LW', 19, 67, 83],
      ['Matija Popović', 'CAM', 19, 68, 85],
      ['Lorenzo Pesce', 'ST', 21, 65, 78],
    ],
  },
  {
    clubKey: 'aston_villa',
    matchKeywords: ['aston villa', 'villa'],
    players: [
      ['Oliwier Zych', 'GK', 20, 67, 82],
      ['Sam Proctor', 'GK', 18, 62, 80],
      ['Sil Swinkels', 'CB', 21, 67, 81],
      ['Josh Feeney', 'CB', 20, 67, 82],
      ['Thierry Katsukunya', 'CB', 19, 64, 80],
      ['Triston Rowe', 'RB', 18, 65, 82],
      ['Finley Munroe', 'LB', 20, 65, 80],
      ['Kerr Smith', 'CB', 20, 66, 81],
      ['Lamare Bogarde', 'CDM', 21, 70, 82],
      ['Jamaldeen Jimoh-Aloba', 'CAM', 18, 66, 84],
      ['Ben Broggio', 'LW', 18, 65, 83],
      ['Aidan Borland', 'CM', 18, 65, 83],
      ['Omari Kellyman', 'CAM', 19, 68, 84],
      ['Kadan Young', 'RW', 19, 66, 82],
      ['Louie Barry', 'ST', 22, 71, 82],
      ['Rory Wilson', 'ST', 19, 67, 84],
      ['Bradley Burrowes', 'RW', 17, 63, 83],
      ['Travis Patterson', 'LB', 19, 64, 80],
    ],
  },
  {
    clubKey: 'newcastle_united',
    matchKeywords: ['newcastle'],
    players: [
      ['Max Thompson', 'GK', 20, 64, 79],
      ['Aidan Harris', 'GK', 18, 62, 80],
      ['Alex Murphy', 'LB', 20, 67, 82],
      ['Cathal Heffernan', 'CB', 20, 65, 80],
      ['Charlie McArthur', 'CB', 20, 65, 80],
      ['Leo Shahar', 'RB', 18, 65, 83],
      ['Dylan Charlton', 'LB', 19, 63, 79],
      ['Ciaran Thompson', 'CB', 19, 63, 78],
      ['Lewis Miley', 'CM', 19, 74, 88],
      ['Alfie Harrison', 'CM', 19, 67, 84],
      ['Travis Hernes', 'CM', 19, 66, 82],
      ['Jamie Miley', 'CDM', 21, 65, 78],
      ['Jay Turner-Cooke', 'CAM', 21, 66, 79],
      ['Anthony Munda', 'CM', 18, 63, 81],
      ['Ben Parkinson', 'ST', 20, 66, 80],
      ['Trevan Sanusi', 'LW', 18, 67, 85],
      ['Sean Neave', 'ST', 18, 64, 82],
      ['Garang Kuol', 'RW', 20, 68, 82],
    ],
  },
  {
    clubKey: 'rb_leipzig',
    matchKeywords: ['leipzig'],
    players: [
      ['Leopold Zingerle', 'GK', 23, 68, 74],
      ['Fernando Dickes', 'GK', 18, 62, 80],
      ['Jonathan Norbye', 'LB', 18, 65, 83],
      ['Frederik Jäkel', 'CB', 23, 70, 79],
      ['Tim Köhler', 'CB', 20, 65, 80],
      ['Leon Koß', 'RB', 19, 64, 80],
      ['Laurin Schößler', 'CB', 19, 64, 80],
      ['Jamie Schuldes', 'RB', 18, 63, 79],
      ['Viggo Gebel', 'CAM', 17, 67, 86],
      ['Winners Osawe', 'CDM', 18, 66, 85],
      ['Nuha Jatta', 'CM', 19, 65, 82],
      ['Amos Gerth', 'CM', 19, 64, 80],
      ['Faik Sakar', 'CAM', 17, 64, 83],
      ['Valentin Sulzbacher', 'CDM', 20, 65, 81],
      ['Robert Ramsak', 'ST', 18, 67, 85],
      ['Yannick Eduardo', 'ST', 19, 66, 83],
      ['Cenny Neumann', 'RW', 18, 64, 81],
      ['Din Klapija', 'ST', 18, 65, 84],
    ],
  },
];

function buildEntityFromTuple(
  clubId: string,
  tuple: CompactReserveTuple,
  index: number
): DynastyPlayerEntity {
  const [name, pos, age, ovr, pot] = tuple;
  const isYouth = age <= 21;

  const attrs = {
    pace: Math.min(92, ovr + 2),
    shooting: pos === 'ST' || pos === 'LW' || pos === 'RW' ? ovr + 2 : ovr - 2,
    passing: pos === 'CM' || pos === 'CAM' || pos === 'CDM' ? ovr + 2 : ovr,
    dribbling: pos === 'LW' || pos === 'RW' || pos === 'CAM' ? ovr + 3 : ovr,
    defending:
      pos === 'CB' || pos === 'LB' || pos === 'RB' || pos === 'CDM'
        ? ovr + 2
        : ovr - 8,
    physical: ovr,
    vision: ovr + 1,
    heading: pos === 'CB' || pos === 'ST' ? ovr + 1 : ovr - 2,
    goalkeeping: pos === 'GK' ? ovr + 2 : 16,
  };

  return {
    id: `res_${clubId}_${index + 1}`,
    name,
    age,
    nationality: resolveReservePlayerNationality(clubId, name),
    shirtNumber: 30 + index,
    primaryPosition: pos,
    secondaryPositions: [],
    attributes: attrs,
    overall: computePositionAwareOverall(pos, attrs),
    potential: pot,
    stamina: 96,
    injuryMatchesRemaining: 0,
    yellowCardsAccumulated: 0,
    suspendedMatchesRemaining: 0,
    seasonStats: {
      appearances: 0,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      averageRating: 6.5,
    },
    reserveStats: {
      appearances: 0,
      goals: 0,
      assists: 0,
      cleanSheets: 0,
      averageRating: 6.5,
    },
    contract: {
      annualSalary: isYouth
        ? RATIONALIZED_CAP_RULES.ACADEMY_TWO_WAY_SALARY
        : 0.45,
      yearsRemaining: 3,
      contractType: isYouth ? 'ROOKIE_SCALE' : 'STANDARD',
      yearsWithClub: 1,
      hasTeamOption: isYouth,
      isTwoWay: false,
    },
  };
}

const CLUB_HOME_NATIONALITY: Record<string, string> = {
  real_madrid: 'Spain',
  fc_barcelona: 'Spain',
  barcelona: 'Spain',
  atletico_madrid: 'Spain',
  manchester_city: 'England',
  man_city: 'England',
  arsenal: 'England',
  liverpool: 'England',
  chelsea: 'England',
  manchester_united: 'England',
  man_united: 'England',
  tottenham_hotspur: 'England',
  aston_villa: 'England',
  newcastle_united: 'England',
  bayern_munich: 'Germany',
  borussia_dortmund: 'Germany',
  bayer_leverkusen: 'Germany',
  rb_leipzig: 'Germany',
  inter_milan: 'Italy',
  ac_milan: 'Italy',
  juventus: 'Italy',
  ssc_napoli: 'Italy',
  napoli: 'Italy',
  as_roma: 'Italy',
  paris_saint_germain: 'France',
  psg: 'France',
  benfica: 'Portugal',
  fc_porto: 'Portugal',
};

const RESERVE_PLAYER_NATIONALITY_OVERRIDES: Record<string, string> = {
  'Diego Kochen': 'United States',
  'Noah Darvich': 'Germany',
  'Pedro Soma': 'United States',
  'Jeremy de León': 'Puerto Rico',
  'Youssef Enríquez': 'Morocco',
  'Jacob Wright': 'England',
  'Ayman Kari': 'France',
  'Kenan Yıldız': 'Turkey',
  'Dean Huijsen': 'Spain',
  'Claudio Echeverri': 'Argentina',
  'Vasilije Adžić': 'Montenegro',
  'Nestory Irankunda': 'Australia',
  'Mathys Tel': 'France',
  'Adam Aznou': 'Morocco',
  'Lovro Zvonarek': 'Croatia',
  'Jon Martín': 'Spain',
  'Senny Mayulu': 'France',
  'Ibrahim Mbaye': 'France',
  'Yoram Zague': 'France',
  'Joane Gadou': 'France',
  'Marc Guiu': 'Spain',
  'Deivid Washington': 'Brazil',
  'Renato Veiga': 'Portugal',
  'Omari Kellyman': 'England',
  'Josh Acheampong': 'England',
  'Toby Collyer': 'England',
  'Ethan Wheatley': 'England',
  'Chido Obi': 'Denmark',
  'Sekou Koné': 'Mali',
  'Harry Amass': 'England',
  'Trey Nyoni': 'England',
  'Rio Ngumoha': 'England',
  'Ben Doak': 'Scotland',
  'Lewis Koumas': 'Wales',
  'Jayden Danns': 'England',
  'Ethan Nwaneri': 'England',
  'Myles Lewis-Skelly': 'England',
  'Ayden Heaven': 'England',
  'Filippo Mane': 'Italy',
  'Cole Campbell': 'United States',
  'Julien Duranville': 'Belgium',
  'Kjell Wätjen': 'Germany',
  'Almugera Kabar': 'Germany',
  'Artem Stepanov': 'Ukraine',
  'Francis Onyeka': 'Germany',
  'Lukas Ullrich': 'Germany',
  'Viggo Gebel': 'Germany',
  'Faik Sakar': 'Germany',
  'Assan Ouédraogo': 'Germany',
  'Mikey Moore': 'England',
  'Lucas Bergvall': 'Sweden',
  'Archie Gray': 'England',
  'Will Lankshear': 'England',
  'Luca Gunter': 'England',
  'Lewis Miley': 'England',
  'Alfie Harrison': 'England',
  'Trevan Sanusi': 'England',
  'Garang Kuol': 'Australia',
  'Alex Jiménez': 'Spain',
  'Álex Jiménez': 'Spain',
  'Francesco Camarda': 'Italy',
  'Mattia Liberali': 'Italy',
  'Kevin Zeroli': 'Italy',
  'Davide Bartesaghi': 'Italy',
  'Silvano Vos': 'Netherlands',
  'Valentín Carboni': 'Argentina',
  'Tomás Palacios': 'Argentina',
  'Aleksandar Stanković': 'Serbia',
  'Mattia Zanotti': 'Italy',
  'Ebenezer Akinsanmiro': 'Nigeria',
  'Simone Pafundi': 'Italy',
  'Samuel Mbangula': 'Belgium',
  'Jonas Rouhi': 'Sweden',
  'Niccolò Savona': 'Italy',
  'Luis Hasa': 'Italy',
  'Giacomo Raspadori': 'Italy',
  'Rafa Marín': 'Spain',
  'Elia Caprile': 'Italy',
  'Matija Popović': 'Serbia',
  'Kadan Young': 'England',
  'Samuel Iling-Junior': 'England',
  'Enzo Barrenechea': 'Argentina',
  'Lamare Bogarde': 'Netherlands',
  'Ilya Kostadinov': 'Bulgaria',
};

function resolveReservePlayerNationality(
  clubId: string,
  playerName: string
): string {
  const override = RESERVE_PLAYER_NATIONALITY_OVERRIDES[playerName];
  if (override) return override;

  const key = clubId.toLowerCase();
  if (CLUB_HOME_NATIONALITY[key]) return CLUB_HOME_NATIONALITY[key];
  for (const [k, nat] of Object.entries(CLUB_HOME_NATIONALITY)) {
    if (key.includes(k)) return nat;
  }
  return 'Spain';
}

/**
 * Mencocokkan klub dengan template 18 pemain asli Cadangan & Akademi miliknya
 */
export function getRealReservePlayersForClub(
  club: Pick<ClubEntity, 'id' | 'name'>,
  fallbackIndex = 0
): DynastyPlayerEntity[] {
  const normalizedId = club.id.toLowerCase();
  const normalizedName = club.name.toLowerCase();

  const matchedTemplate =
    REAL_CLUB_RESERVE_TEMPLATES.find(
      (tpl) =>
        normalizedId.includes(tpl.clubKey) ||
        tpl.matchKeywords.some(
          (kw) => normalizedId.includes(kw) || normalizedName.includes(kw)
        )
    ) ??
    REAL_CLUB_RESERVE_TEMPLATES[
      fallbackIndex % REAL_CLUB_RESERVE_TEMPLATES.length
    ];

  return matchedTemplate.players.map((tuple, idx) =>
    buildEntityFromTuple(club.id, tuple, idx)
  );
}

/**
 * 1. MODE ORIGINAL BAWAAN GAME: Mengisi 18 pemain asli Tim Cadangan & Akademi pada semua 20 klub
 */
export function populateAllOriginalReserveTeams(
  clubs: ClubEntity[]
): ClubEntity[] {
  return clubs.map((club, idx) => ({
    ...club,
    reserveAcademyRoster: getRealReservePlayersForClub(club, idx),
  }));
}

/**
 * 2. MODE DRAFT (FANTASY GAME): Mengumpulkan seluruh 360 pemain asli Tim Cadangan & Akademi
 *    untuk dibagikan lewat Auto-Draft setelah Draft Tim Utama selesai
 */
export function buildRealReserveDraftPoolFromAllClubs(
  clubs: ClubEntity[]
): DynastyPlayerEntity[] {
  const pool: DynastyPlayerEntity[] = [];
  clubs.forEach((club, idx) => {
    pool.push(...getRealReservePlayersForClub(club, idx));
  });
  return pool;
}
