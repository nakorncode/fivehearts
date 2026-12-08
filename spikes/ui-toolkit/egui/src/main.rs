use eframe::egui;
use egui::{FontData, FontFamily, FontInsert, FontPriority, InsertFontFamily};
use egui_extras::{Column, TableBuilder};

const ROW_COUNT: usize = 1000;
const SAMPLES: [(&str, &str); 6] = [
    ("ที่นี่ที่เดิม น้ำตาผู้หญิง", "ปั๊มป์ ฟ้าใส"),
    ("อยู่ต่อเลยได้ไหม", "สิงโต นำโชค"),
    ("ฝั่งฝัน ปิ๊งรัก", "บอดี้สแลม"),
    ("夜に駆ける", "YOASOBI"),
    ("アイドル", "YOASOBI"),
    ("Bohemian Rhapsody", "Queen"),
];

struct App;

impl eframe::App for App {
    fn ui(&mut self, ui: &mut egui::Ui, _frame: &mut eframe::Frame) {
        egui::CentralPanel::default().show(ui, |ui| {
            TableBuilder::new(ui)
                .striped(true)
                .column(Column::exact(50.0))
                .column(Column::remainder().at_least(200.0))
                .column(Column::exact(170.0))
                .column(Column::exact(100.0))
                .column(Column::exact(110.0))
                .header(22.0, |mut header| {
                    for title in ["#", "Title", "Artist", "Hearts", "Views"] {
                        header.col(|ui| {
                            ui.strong(title);
                        });
                    }
                })
                .body(|body| {
                    body.rows(20.0, ROW_COUNT, |mut row| {
                        let i = row.index();
                        let (title, artist) = SAMPLES[i % 6];
                        let hearts = "♥".repeat(1 + i % 5);
                        let views = i * 12345;
                        row.col(|ui| {
                            ui.label(i.to_string());
                        });
                        row.col(|ui| {
                            ui.label(format!("{title} ({i})"));
                        });
                        row.col(|ui| {
                            ui.label(artist);
                        });
                        row.col(|ui| {
                            ui.label(hearts);
                        });
                        row.col(|ui| {
                            ui.label(views.to_string());
                        });
                    });
                });
        });
    }
}

fn install_fonts(ctx: &egui::Context) {
    let files = [
        ("leelawui", r"C:\Windows\Fonts\LeelawUI.ttf"),
        ("yugothm", r"C:\Windows\Fonts\YuGothM.ttc"),
    ];
    for (name, path) in files {
        match std::fs::read(path) {
            Ok(bytes) => ctx.add_font(FontInsert::new(
                name,
                FontData::from_owned(bytes),
                vec![InsertFontFamily {
                    family: FontFamily::Proportional,
                    priority: FontPriority::Lowest,
                }],
            )),
            Err(err) => eprintln!("font {path} not loaded: {err}"),
        }
    }
}

fn main() -> eframe::Result {
    let options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default()
            .with_title("fivehearts-ui-egui")
            .with_inner_size([900.0, 600.0]),
        ..Default::default()
    };
    eframe::run_native(
        "fivehearts-ui-egui",
        options,
        Box::new(|cc| {
            install_fonts(&cc.egui_ctx);
            Ok(Box::new(App))
        }),
    )
}
