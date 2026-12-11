/****** Migración: agregar columna para "Σ Frag's < 10cm (m)" (small_frag_m)
     en dbo.LogueoGeotecnicoGeneral. Idempotente: segura si ya existe. ******/

IF COL_LENGTH('dbo.LogueoGeotecnicoGeneral', 'SmallFrag_m') IS NULL
BEGIN
    ALTER TABLE [dbo].[LogueoGeotecnicoGeneral] ADD [SmallFrag_m] [decimal](10, 2) NULL;
END
GO
